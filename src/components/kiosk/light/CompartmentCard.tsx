import { useEffect, useState } from 'react';
import { Package, Lock, Unlock, AlertTriangle } from 'lucide-react';
import type { SimCompartment } from '../../../types/locker/simulation';
import { colors } from './tokens';

interface CompartmentCardProps {
  compartment: SimCompartment;
  isOpen?: boolean;
  isSelected?: boolean;
  sensorHasItem?: boolean;
  sensorWarning?: boolean;
  onSelect?: () => void;
  onCloseAttempt?: () => void;
}

const getStatusColors = (status: SimCompartment['status'], isOpen: boolean, sensorWarning: boolean) => {
  if (isOpen) {
    if (sensorWarning) {
      return {
        border: 'border-rose-500',
        bg: 'bg-rose-50',
        icon: <AlertTriangle size={20} className="text-rose-500" />,
        label: 'Đang mở (Cảnh báo)',
        textColor: 'text-rose-700',
        glow: 'shadow-[0_0_0_2px_rgba(244,63,94,0.2)]',
      };
    }
    return {
      border: 'border-emerald-500',
      bg: 'bg-emerald-50',
      icon: <Unlock size={20} className="text-emerald-600" />,
      label: 'Đang mở',
      textColor: 'text-emerald-700',
      glow: 'shadow-[0_0_0_2px_rgba(16,185,129,0.2)]',
    };
  }

  switch (status) {
    case 'AVAILABLE':
      return {
        border: 'border-slate-300',
        bg: 'bg-white',
        icon: <Lock size={20} className="text-slate-400" />,
        label: 'Trống',
        textColor: 'text-slate-600',
        glow: '',
      };
    case 'RESERVED':
      return {
        border: 'border-sky-300',
        bg: 'bg-sky-50',
        icon: <Lock size={20} className="text-sky-500" />,
        label: 'Giữ chỗ',
        textColor: 'text-sky-700',
        glow: 'shadow-[0_0_0_2px_rgba(56,189,248,0.2)]',
      };
    case 'OCCUPIED':
      return {
        border: 'border-amber-300',
        bg: 'bg-amber-50',
        icon: <Package size={20} className="text-amber-500" />,
        label: 'Có hàng',
        textColor: 'text-amber-700',
        glow: 'shadow-[0_0_0_2px_rgba(245,158,11,0.2)]',
      };
    case 'MAINTENANCE':
      return {
        border: 'border-rose-300',
        bg: 'bg-rose-50',
        icon: <AlertTriangle size={20} className="text-rose-500" />,
        label: 'Bảo trì',
        textColor: 'text-rose-700',
        glow: 'shadow-[0_0_0_2px_rgba(244,63,94,0.2)]',
      };
    case 'ERROR':
      return {
        border: 'border-rose-400',
        bg: 'bg-rose-100',
        icon: <AlertTriangle size={20} className="text-rose-600" />,
        label: 'Lỗi',
        textColor: 'text-rose-800',
        glow: 'shadow-[0_0_0_2px_rgba(244,63,94,0.3)]',
      };
    case 'OUT_OF_SERVICE':
      return {
        border: 'border-slate-300',
        bg: 'bg-slate-50',
        icon: <Lock size={20} className="text-slate-400" />,
        label: 'Ngừng phục vụ',
        textColor: 'text-slate-500',
        glow: '',
      };
  }
};

const getCompartmentSizeClass = (size: 'S' | 'M' | 'L') => {
  switch (size) {
    case 'S': return 'h-24';
    case 'M': return 'h-32';
    case 'L': return 'h-40';
  }
};

export const CompartmentCard = ({
  compartment,
  isOpen = false,
  isSelected = false,
  sensorHasItem,
  sensorWarning,
  onSelect,
  onCloseAttempt,
}: CompartmentCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const statusColors = getStatusColors(compartment.status, isOpen, sensorWarning || false);
  const sizeClass = getCompartmentSizeClass(compartment.size);

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-lg border transition-all duration-200 ${
        isOpen ? 'z-20' : isSelected ? 'z-10' : ''
      } ${statusColors.border} ${statusColors.glow}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => (isOpen && onCloseAttempt ? onCloseAttempt() : onSelect ? onSelect() : undefined)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (isOpen && onCloseAttempt) onCloseAttempt();
          else if (onSelect) onSelect();
        }
      }}
      style={{
        backgroundColor: isHovered && !isOpen ? colors.background : statusColors.bg,
        cursor: isOpen || onSelect ? 'pointer' : 'default',
      }}
    >
      {/* Header: Code + Size */}
      <div className="flex items-center justify-between px-3 py-2">
        <span className="font-mono font-bold text-slate-900">{compartment.code}</span>
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-medium"
          style={{ backgroundColor: colors.background, color: colors.textSecondary, border: `1px solid ${colors.border}` }}
        >
          {compartment.size}
        </span>
      </div>

      {/* Body: Status Icon & Label */}
      <div className="flex flex-1 flex-col items-center justify-center px-3 pb-3">
        <div className="mb-2">{statusColors.icon}</div>
        <span className={`text-sm font-semibold ${statusColors.textColor}`}>{statusColors.label}</span>
      </div>

      {/* Footer: Item Label (if occupied) */}
      {compartment.status === 'OCCUPIED' && compartment.itemLabel && (
        <div className="px-3 pb-2">
          <p className="text-xs text-slate-600 line-clamp-1" title={compartment.itemLabel}>
            {compartment.itemLabel}
          </p>
        </div>
      )}

      {/* Selection indicator */}
      {isSelected && !isOpen && (
        <div
          className="absolute inset-0 rounded-lg border-2"
          style={{ borderColor: colors.accent, pointerEvents: 'none' }}
        />
      )}
    </div>
  );
};
