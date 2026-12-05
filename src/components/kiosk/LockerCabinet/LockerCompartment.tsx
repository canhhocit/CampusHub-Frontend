import { Lock, Package, Unlock } from 'lucide-react';
import type { LockerActionType, SimCompartment } from '../../../types/locker/simulation';
import { compartmentStatusLabel } from '../../../features/locker-simulation/statusLabel';

interface LockerCompartmentProps {
  compartment: SimCompartment;
  isOpen: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  sensorHasItem: boolean;
  sensorWarning: boolean;
  activeSessionType: LockerActionType | null;
  showSensor: boolean;
  onToggleParcelInside: () => void;
  onDoorCloseAttempt: () => void;
  onSelect: (compartment: SimCompartment) => void;
}

const sizeClass = (size: SimCompartment['size']) => {
  if (size === 'S') return 'h-24';
  if (size === 'L') return 'h-36';
  return 'h-28';
};

export const LockerCompartment = ({
  compartment,
  isOpen,
  isSelected,
  isHighlighted,
  sensorHasItem,
  sensorWarning,
  activeSessionType,
  showSensor,
  onToggleParcelInside,
  onDoorCloseAttempt,
  onSelect,
}: LockerCompartmentProps) => {
  const isDeposit = activeSessionType === 'SELLER_DEPOSIT' || activeSessionType === 'RETURN_DEPOSIT';
  const hasParcel = isOpen ? sensorHasItem : compartment.status === 'OCCUPIED';
  const statusLabel = compartmentStatusLabel(compartment.status);

  return (
    <div className={`relative locker-perspective ${sizeClass(compartment.size)}`}>
      <div
        className={`absolute inset-0 flex flex-col justify-between rounded-lg border p-2 ${
          isOpen
            ? sensorWarning
              ? 'border-error-600 bg-error-50'
              : 'border-accent-600 bg-accent-50'
            : 'border-border bg-background'
        }`}
      >
        <div className="flex items-center justify-between text-xs text-primary/70">
          <span>
            {compartment.code} · {compartment.size}
          </span>
          {showSensor && (
            <span className={hasParcel ? 'text-warning-800' : 'text-accent-700'}>
              {hasParcel ? 'Có hàng' : 'Trống'}
            </span>
          )}
        </div>
        <div className="flex flex-1 items-center justify-center">
          {hasParcel ? (
            <button
              type="button"
              disabled={!isOpen}
              onClick={isOpen ? onToggleParcelInside : undefined}
              className="flex max-w-full flex-col items-center gap-1 rounded-md border border-warning-100 bg-warning-50 px-2 py-1.5 text-warning-800 disabled:cursor-default"
            >
              <Package size={18} aria-hidden="true" />
              <span className="max-w-[8rem] truncate text-xs">{compartment.itemLabel || 'Hàng trong ngăn'}</span>
            </button>
          ) : isOpen ? (
            <button
              type="button"
              onClick={onToggleParcelInside}
              className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-accent-600 text-xs text-accent-700"
            >
              <Package size={16} aria-hidden="true" />
              {isDeposit ? 'Đặt hàng vào' : 'Ngăn trống'}
            </button>
          ) : (
            <span className="text-xs text-primary/40">Không có hàng</span>
          )}
        </div>
      </div>

      <div
        data-open={isOpen ? 'true' : 'false'}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (isOpen) onDoorCloseAttempt();
          else onSelect(compartment);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (isOpen) onDoorCloseAttempt();
            else onSelect(compartment);
          }
        }}
        aria-pressed={isSelected}
        aria-label={isOpen ? `Đóng cửa ngăn ${compartment.code}` : `Xem ngăn ${compartment.code}, ${statusLabel}`}
        className="locker-door-leaf absolute inset-0 cursor-pointer rounded-lg"
      >
        <div
          className={`locker-door-face absolute inset-0 flex flex-col justify-between rounded-lg border p-2.5 ${
            isOpen
              ? 'border-accent-600 bg-white'
              : isSelected
                ? 'border-primary bg-white ring-2 ring-primary'
                : isHighlighted
                  ? 'border-warning-700 bg-warning-50'
                  : 'border-border bg-surface hover:bg-background'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-primary">
              {compartment.code}
              <span className="ml-1.5 text-xs font-medium text-primary/60">{compartment.size}</span>
            </span>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                compartment.status === 'AVAILABLE'
                  ? 'bg-accent-600'
                  : compartment.status === 'RESERVED'
                    ? 'bg-warning-700'
                    : compartment.status === 'OCCUPIED'
                      ? 'bg-primary'
                      : 'bg-error-600'
              }`}
              aria-hidden="true"
            />
          </div>
          <div className="flex items-center justify-between text-primary/70">
            {isOpen ? <Unlock size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
            <span className="text-xs">{isOpen ? 'Đang mở' : statusLabel}</span>
          </div>
        </div>
        <div className="locker-door-back absolute inset-0 flex items-center justify-center rounded-lg border border-border bg-background text-xs text-primary">
          Bấm để đóng {compartment.code}
        </div>
      </div>
    </div>
  );
};
