import React from 'react';

export type BadgeVariant = 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  brand: 'bg-accent-50 text-accent-700 border-accent-100',
  success: 'bg-success-50 text-success-700 border-success-100',
  warning: 'bg-warning-50 text-warning-700 border-warning-100',
  danger: 'bg-error-50 text-error-700 border-error-100',
  info: 'bg-info-50 text-info-700 border-info-100',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

const sizeStyles = {
  sm: 'text-[11px] px-2 py-0.5 rounded-control gap-1',
  md: 'text-xs px-2.5 py-1 rounded-surface gap-1.5',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'sm',
  icon,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center font-semibold border shrink-0 transition-colors ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
