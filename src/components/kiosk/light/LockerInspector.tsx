import type { DemoOrderState, SimCompartment, SimMode, TelemetryEntry } from '../../../types/locker/simulation';
import { compartmentStatusLabel, orderStatusLabel } from '../../../features/locker-simulation/statusLabel';
import { colors } from './tokens';

interface LockerInspectorProps {
  mode: SimMode;
  compartment: SimCompartment | null;
  openCode: string | null;
  sensorHasItem: boolean;
  sensorWarning: boolean;
  demoOrder: DemoOrderState | null;
  events: TelemetryEntry[];
  onDeposit?: () => void;
  onPickup?: () => void;
}

const Row = ({ label, value }: { label: string; value: string | React.ReactNode }) => (
  <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2.5 last:border-b-0 text-sm">
    <span className="text-slate-500">{label}</span>
    <span className="text-right font-medium text-slate-900">{value}</span>
  </div>
);

export const LockerInspector = ({
  mode,
  compartment,
  openCode,
  sensorHasItem,
  sensorWarning,
  demoOrder,
  events,
  onDeposit,
  onPickup,
}: LockerInspectorProps) => {
  if (!compartment) {
    return (
      <section className="rounded-xl border bg-white p-4" style={{ borderColor: colors.border }} aria-label="Chi tiết ngăn">
        <h2 className="text-sm font-semibold text-slate-900">Chi tiết ngăn</h2>
        <p className="mt-2 text-sm text-slate-500">
          Chọn một ngăn trên tủ để xem trạng thái và việc có thể làm.
        </p>
      </section>
    );
  }

  const relatedOrder =
    mode === 'DEMO' &&
    demoOrder &&
    (demoOrder.compartmentCode === compartment.code || demoOrder.returnCompartmentCode === compartment.code)
      ? demoOrder
      : null;
  const isOpen = openCode === compartment.code;
  const doorLabel = isOpen ? 'Đang mở' : 'Đang đóng';

  return (
    <section
      className="rounded-xl border bg-white p-4"
      style={{ borderColor: colors.border }}
      aria-label={`Chi tiết ngăn ${compartment.code}`}
    >
      <h2 className="text-sm font-semibold text-slate-900">Ngăn {compartment.code}</h2>

      <div className="mt-3">
        <Row
          label="Kích thước"
          value={mode === 'LIVE' ? `${compartment.size} · API không trả cỡ ngăn` : compartment.size}
        />
        <Row label="Trạng thái" value={compartmentStatusLabel(compartment.status)} />
        <Row label="Cửa" value={doorLabel} />

        {mode === 'DEMO' && isOpen && (
          <Row
            label="Cảm biến mô phỏng"
            value={sensorWarning ? 'Cảnh báo' : sensorHasItem ? 'Có hàng' : 'Trống'}
          />
        )}

        {mode === 'LIVE' && isOpen && (
          <Row
            label="Cảm biến phiên"
            value={sensorHasItem ? 'Người dùng báo có hàng' : 'Người dùng báo trống'}
          />
        )}

        {mode === 'LIVE' && !isOpen && (
          <Row label="Cảm biến" value="Backend không trả trạng thái cảm biến" />
        )}

        {relatedOrder ? (
          <>
            <Row label="Đơn mô phỏng" value={relatedOrder.orderNumber} />
            <Row label="Trạng thái đơn" value={orderStatusLabel(relatedOrder.status)} />
            <Row label="Ký quỹ mô phỏng" value={relatedOrder.escrowStatus} />
          </>
        ) : (
          <Row
            label="Đơn hàng"
            value={mode === 'LIVE' ? 'API ngăn không kèm đơn hàng' : 'Không gắn với đơn đang chạy'}
          />
        )}
      </div>

      {mode === 'DEMO' && onDeposit && onPickup && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onDeposit}
            className="rounded-md border px-3 py-2 text-xs font-semibold transition-colors"
            style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background, color: colors.textPrimary }}
          >
            Mở màn gửi hàng
          </button>
          <button
            type="button"
            onClick={onPickup}
            className="rounded-md border px-3 py-2 text-xs font-semibold transition-colors"
            style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background, color: colors.textPrimary }}
          >
            Mở màn nhập PIN
          </button>
        </div>
      )}

      <div className="mt-4">
        <h3 className="text-xs font-semibold text-slate-700">Sự kiện của ngăn</h3>
        {events.length === 0 ? (
          <p className="mt-1 text-sm text-slate-500">Chưa có sự kiện nào nhắc tới ngăn này.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {events.slice(0, 4).map((event) => (
              <li key={event.id} className="text-sm text-slate-700">
                {event.time} · {event.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
