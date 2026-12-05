import { CompartmentCard } from './CompartmentCard';
import type { SimCompartment } from '../../../types/locker/simulation';
import { colors } from './tokens';

interface CompartmentGridProps {
  compartments: SimCompartment[];
  openCompartmentCode?: string | null;
  activeActionType?: 'SELLER_DEPOSIT' | 'RETURN_DEPOSIT' | 'BUYER_PICKUP' | 'RETURN_PICKUP' | null;
  sensorHasItem?: boolean;
  sensorWarning?: boolean;
  highlightedCode?: string | null;
  selectedCode?: string | null;
  onSelectCompartment?: (compartment: SimCompartment) => void;
  onDoorCloseAttempt?: () => void;
}

const getCompartmentGridClass = (size: 'S' | 'M' | 'L') => {
  switch (size) {
    case 'S': return 'h-24';
    case 'M': return 'h-32';
    case 'L': return 'h-40';
  }
};

export const CompartmentGrid = ({
  compartments,
  openCompartmentCode,
  activeActionType,
  sensorHasItem,
  sensorWarning,
  highlightedCode,
  selectedCode,
  onSelectCompartment,
  onDoorCloseAttempt,
}: CompartmentGridProps) => {
  return (
    <section
      className="rounded-xl border bg-white p-4"
      style={{ borderColor: colors.border }}
      aria-label="Mãu tủ thông minh"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Trạng thái ngăn</h2>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Trống
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Có hàng
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Giữ chỗ
          </span>
        </div>
      </div>

      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        style={{ gap: '0.75rem' }}
      >
        {compartments.map((comp) => {
          const isOpen = openCompartmentCode === comp.code;
          const isSelected = selectedCode === comp.code && !isOpen;
          const isHighlighted = highlightedCode === comp.code && !isOpen;
          const compartmentSensorWarning = isOpen && (sensorWarning || false);

          return (
            <CompartmentCard
              key={comp.id}
              compartment={comp}
              isOpen={isOpen}
              isSelected={isSelected || isHighlighted}
              sensorHasItem={sensorHasItem}
              sensorWarning={compartmentSensorWarning}
              onSelect={() => onSelectCompartment?.(comp)}
              onCloseAttempt={isOpen ? onDoorCloseAttempt : undefined}
            />
          );
        })}
      </div>

      {/* Info strip when door is open */}
      {openCompartmentCode && (
        <div
          className="mt-4 rounded-lg border p-3 text-sm"
          style={{
            border: sensorWarning
              ? `1px solid ${colors.error}`
              : `1px solid ${colors.success}`,
            backgroundColor: sensorWarning ? '#FEF2F2' : '#ECFDF5',
            color: sensorWarning ? '#991B1B' : '#065F46',
          }}
        >
          <span className="font-semibold">Ngăn {openCompartmentCode} đang mở:</span>{' '}
          {sensorHasItem
            ? 'Cảm biến phát hiện hàng. Bạn có thể lấy hàng ra.'
            : 'Cảm biến trống. Bạn có thể đặt hàng vào.'}
        </div>
      )}
    </section>
  );
};
