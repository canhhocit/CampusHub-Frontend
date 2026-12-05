import type { LockerActionType, SimCompartment } from '../../../types/locker/simulation';
import { LockerCompartment } from './LockerCompartment';

interface PhysicalLockerCabinetProps {
  stationName: string;
  stationLocation: string;
  compartments: SimCompartment[];
  openCompartmentCode: string | null;
  activeSessionType: LockerActionType | null;
  sensorHasItem: boolean;
  sensorWarning: boolean;
  highlightedCode?: string | null;
  selectedCode?: string | null;
  sensorReadoutAvailable: boolean;
  onToggleParcelInside: () => void;
  onDoorCloseAttempt: () => void;
  onSelectCompartment?: (compartment: SimCompartment) => void;
}

export const PhysicalLockerCabinet = ({
  stationName,
  stationLocation,
  compartments,
  openCompartmentCode,
  activeSessionType,
  sensorHasItem,
  sensorWarning,
  highlightedCode,
  selectedCode,
  sensorReadoutAvailable,
  onToggleParcelInside,
  onDoorCloseAttempt,
  onSelectCompartment,
}: PhysicalLockerCabinetProps) => (
  <section className="overflow-hidden rounded-xl border border-border bg-surface" aria-label="Tủ đồ vật lý">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div>
        <h2 className="text-sm font-semibold text-primary">{stationName}</h2>
        <p className="text-xs text-primary/70">{stationLocation}</p>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-primary/70">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent-600" /> Trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning-700" /> Giữ chỗ
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-primary" /> Có hàng
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-error-600" /> Bảo trì
        </span>
      </div>
    </div>

    <div className="p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {compartments.map((compartment) => (
          <LockerCompartment
            key={compartment.id}
            compartment={compartment}
            isOpen={openCompartmentCode === compartment.code}
            isSelected={selectedCode === compartment.code}
            isHighlighted={highlightedCode === compartment.code && openCompartmentCode !== compartment.code}
            sensorHasItem={sensorHasItem}
            sensorWarning={sensorWarning && openCompartmentCode === compartment.code}
            activeSessionType={activeSessionType}
            showSensor={sensorReadoutAvailable && openCompartmentCode === compartment.code}
            onToggleParcelInside={onToggleParcelInside}
            onDoorCloseAttempt={onDoorCloseAttempt}
            onSelect={(item) => onSelectCompartment?.(item)}
          />
        ))}
      </div>

      {openCompartmentCode && (
        <div
          className={`mt-4 flex flex-col gap-3 rounded-lg border px-3 py-3 sm:flex-row sm:items-center sm:justify-between ${
            sensorWarning ? 'border-error-600 bg-error-50 text-error-700' : 'border-border bg-background text-primary'
          }`}
        >
          <p className="text-sm">
            Ngăn {openCompartmentCode} đang mở.
            {sensorReadoutAvailable
              ? sensorHasItem
                ? ' Cảm biến mô phỏng đang thấy hàng.'
                : ' Cảm biến mô phỏng đang trống.'
              : ' Trạng thái cảm biến là lựa chọn của phiên làm việc, không phải số đo phần cứng.'}
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={onToggleParcelInside}
              className="rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold"
            >
              {sensorHasItem ? 'Lấy hàng ra' : 'Đặt hàng vào'}
            </button>
            <button
              type="button"
              onClick={onDoorCloseAttempt}
              className="rounded-md bg-accent-700 px-3 py-2 text-xs font-semibold text-white"
            >
              Đóng cửa
            </button>
          </div>
        </div>
      )}
    </div>
  </section>
);
