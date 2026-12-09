import React from 'react';
import { PackageOpen } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 py-12 sm:py-16 text-center bg-surface rounded-none border border-border font-sans ${className}`}
    >
      <div className="w-11 h-11 rounded-none bg-background text-[#111111] border border-border flex items-center justify-center mb-3.5">
        {icon || <PackageOpen size={20} />}
      </div>
      <h3 className="font-display text-sm sm:text-base font-bold text-[#111111] tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-[#5C5B57] max-w-sm mt-1.5 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <Button className="mt-5" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};
