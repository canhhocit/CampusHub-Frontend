import { LoaderCircle, type LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'quiet';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: LucideIcon;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
  secondary: 'border border-border bg-surface text-primary hover:bg-background',
  success: 'bg-accent-700 text-white hover:bg-accent-900',
  warning: 'bg-warning-700 text-white hover:bg-warning-800',
  danger: 'bg-error-600 text-white hover:bg-error-700',
  quiet: 'bg-transparent text-primary hover:bg-background',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-11 rounded-control px-3 text-xs',
  md: 'min-h-11 rounded-control px-4 text-sm',
  lg: 'min-h-12 rounded-control px-5 text-sm',
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon: Icon,
  type = 'button',
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) => (
  <button
    {...props}
    type={type}
    disabled={disabled || isLoading}
    aria-busy={isLoading || undefined}
    className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
  >
    {isLoading ? (
      <LoaderCircle size={16} className="shrink-0 animate-spin" aria-hidden="true" />
    ) : Icon ? (
      <Icon size={16} className="shrink-0" aria-hidden="true" />
    ) : null}
    {children}
  </button>
);
