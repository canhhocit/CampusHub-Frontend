import React, { useState, useRef, useImperativeHandle } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ label, error, hint, id, className = '', containerClassName = '', ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const internalInputRef = useRef<HTMLInputElement | null>(null);

    useImperativeHandle(ref, () => internalInputRef.current as HTMLInputElement);

    const inputId = id || props.name || undefined;

    const toggleVisibility = () => {
      const input = internalInputRef.current;
      if (input) {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        setShowPassword((prev) => !prev);
        requestAnimationFrame(() => {
          if (input) {
            input.focus();
            if (start !== null && end !== null) {
              input.setSelectionRange(start, end);
            }
          }
        });
      } else {
        setShowPassword((prev) => !prev);
      }
    };

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        {label && (
          <label htmlFor={inputId} className="block font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5B57]">
            {label}
            {props.required && <span className="text-error-600 ml-0.5">*</span>}
          </label>
        )}

        <div className="relative rounded-none">
          <input
            {...props}
            ref={internalInputRef}
            id={inputId}
            type={showPassword ? 'text' : 'password'}
            className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-none border bg-white text-[#111111] placeholder:text-[#8E8C86] transition-colors focus:outline-hidden pr-11 ${
              error
                ? 'border-error-600 focus:border-error-700'
                : 'border-[#D8D6D0] focus:border-[#111111] hover:border-[#111111]'
            } ${props.disabled ? 'bg-[#F2F1EC] text-[#8E8C86] cursor-not-allowed' : ''} ${className}`}
          />

          <button
            type="button"
            onClick={toggleVisibility}
            disabled={props.disabled}
            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={showPassword}
            tabIndex={0}
            className="absolute right-1 top-1/2 -translate-y-1/2 p-2 rounded-none text-[#5C5B57] hover:text-[#111111] hover:bg-[#F2F1EC] focus:outline-hidden transition disabled:opacity-40 cursor-pointer"
          >
            {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          </button>
        </div>

        {hint && !error && <p className="text-[11px] text-[#5C5B57]">{hint}</p>}
        {error && <p className="text-[11px] font-medium text-error-600">{error}</p>}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';
