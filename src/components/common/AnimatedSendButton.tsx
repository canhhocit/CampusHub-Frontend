import React, { useState, useEffect } from 'react';
import { Send, Check, Loader2 } from 'lucide-react';

export interface AnimatedSendButtonProps {
  type?: 'button' | 'submit' | 'reset';
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  isPending?: boolean;
  isSuccess?: boolean;
  disabled?: boolean;
  defaultText?: string;
  loadingText?: string;
  successText?: string;
  className?: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  variant?: 'emerald' | 'slate' | 'indigo';
  ariaLabel?: string;
}

export const AnimatedSendButton: React.FC<AnimatedSendButtonProps> = ({
  type = 'submit',
  onClick,
  isPending = false,
  isSuccess = false,
  disabled = false,
  defaultText = 'Gửi đi',
  loadingText = 'Đang gửi...',
  successText = 'Thành công!',
  className = '',
  icon: IconComponent = Send,
  variant = 'emerald',
  ariaLabel,
}) => {
  const [internalFlying, setInternalFlying] = useState(false);
  const [showSuccessState, setShowSuccessState] = useState(false);

  useEffect(() => {
    if (isPending) {
      setInternalFlying(true);
    } else {
      setInternalFlying(false);
    }
  }, [isPending]);

  useEffect(() => {
    if (isSuccess) {
      setShowSuccessState(true);
      const timer = setTimeout(() => {
        setShowSuccessState(false);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isSuccess]);

  const variantStyles = {
    emerald: 'bg-[#0F6B52] hover:bg-[#0A5440] text-white border border-[#0A5440]',
    slate: 'bg-[#111111] hover:bg-[#2A2A2A] text-white border border-[#111111]',
    indigo: 'bg-[#111111] hover:bg-[#2A2A2A] text-white border border-[#111111]',
  };

  const successStyle = 'bg-[#0A5440] text-white border border-[#06382B]';

  return (
    <button
      type={type}
      disabled={disabled || isPending}
      onClick={onClick}
      aria-label={ariaLabel || defaultText}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-none text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none ${
        showSuccessState ? successStyle : variantStyles[variant]
      } ${className}`}
    >
      {showSuccessState ? (
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-none bg-white/20 flex items-center justify-center animate-pop-check">
            <Check size={14} className="stroke-[3] text-white" />
          </span>
          <span>{successText}</span>
        </span>
      ) : isPending ? (
        <span className="inline-flex items-center gap-2">
          {internalFlying ? (
            <span className="relative inline-flex items-center justify-center w-4 h-4">
              <IconComponent size={15} className="animate-plane-takeoff text-white" />
              <Loader2 size={14} className="animate-spin text-white/80 absolute inset-0 m-auto" />
            </span>
          ) : (
            <Loader2 size={14} className="animate-spin text-white" />
          )}
          <span>{loadingText}</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-2 group">
          <span className="transition-transform duration-150 group-hover:translate-x-0.5">
            <IconComponent size={15} />
          </span>
          <span>{defaultText}</span>
        </span>
      )}
    </button>
  );
};
