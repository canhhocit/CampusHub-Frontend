import type { DemoOrderState, SimCompartment, SimMode, TelemetryEntry } from '../../types/locker/simulation';
import { compartmentStatusLabel, orderStatusLabel } from '../../features/locker-simulation/statusLabel';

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

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start justify-between gap-3 border-b border-border py-2 text-sm last:border-b-0">
    <span className="text-primary/70">{label}</span>
    <span className="text-right font-medium text-primary">{value}</span>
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
      <section className="rounded-xl border border-border bg-surface p-4" aria-label="Chi tiết ngăn">
        <h2 className="text-sm font-semibold text-primary">Chi tiết ngăn</h2>
        <p className="mt-2 text-sm text-primary/70">Chọn một ngăn trên tủ để xem trạng thái và việc có thể làm.</p>
      </section>
    );
  }

  const relatedOrder =
    mode === 'DEMO' && demoOrder && (demoOrder.compartmentCode === compartment.code || demoOrder.returnCompartmentCode === compartment.code)
      ? demoOrder
      : null;
  const isOpen = openCode === compartment.code;
  const doorLabel = isOpen ? 'Đang mở' : 'Đang đóng';

  return (
    <section className="rounded-xl border border-border bg-surface p-4" aria-label={`Chi tiết ngăn ${compartment.code}`}>
      <h2 className="text-sm font-semibold text-primary">Ngăn {compartment.code}</h2>
      <div className="mt-2">
        <Row label="Kích thước" value={mode === 'LIVE' ? `${compartment.size} · API không trả cỡ ngăn` : compartment.size} />
        <Row label="Trạng thái" value={compartmentStatusLabel(compartment.status)} />
        <Row label="Cửa" value={doorLabel} />
        {mode === 'DEMO' && isOpen && (
          <Row label="Cảm biến mô phỏng" value={sensorWarning ? 'Cảnh báo' : sensorHasItem ? 'Có hàng' : 'Trống'} />
        )}
        {mode === 'LIVE' && isOpen && (
          <Row label="Cảm biến phiên" value={sensorHasItem ? 'Người dùng báo có hàng' : 'Người dùng báo trống'} />
        )}
        {mode === 'LIVE' && !isOpen && <Row label="Cảm biến" value="Backend không trả trạng thái cảm biến" />}
        {relatedOrder ? (
          <>
            <Row label="Đơn mô phỏng" value={relatedOrder.orderNumber} />
            <Row label="Trạng thái đơn" value={orderStatusLabel(relatedOrder.status)} />
            <Row label="Ký quỹ mô phỏng" value={relatedOrder.escrowStatus} />
          </>
        ) : (
          <Row label="Đơn hàng" value={mode === 'LIVE' ? 'API ngăn không kèm đơn hàng' : 'Không gắn với đơn đang chạy'} />
        )}
      </div>

      {mode === 'DEMO' && onDeposit && onPickup && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={onDeposit} className="rounded-md border border-border px-3 py-2 text-xs font-semibold">
            Mở màn gửi hàng
          </button>
          <button type="button" onClick={onPickup} className="rounded-md border border-border px-3 py-2 text-xs font-semibold">
            Mở màn nhập PIN
          </button>
        </div>
      )}

      <div className="mt-4">
        <h3 className="text-xs font-semibold text-primary">Sự kiện của ngăn</h3>
        {events.length === 0 ? (
          <p className="mt-1 text-sm text-primary/70">Chưa có sự kiện nào nhắc tới ngăn này.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {events.slice(0, 4).map((event) => (
              <li key={event.id} className="text-xs text-primary/80">
                {event.time} · {event.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
