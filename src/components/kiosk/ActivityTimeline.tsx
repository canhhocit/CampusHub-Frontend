import type { TelemetryEntry, TelemetryTag } from '../../types/locker/simulation';

const tagLabel: Record<TelemetryTag, string> = {
  API: 'API',
  SENSOR: 'Cảm biến',
  SOLENOID: 'Chốt cửa',
  REED: 'Cửa',
  ESCROW: 'Ký quỹ',
  WARN: 'Cảnh báo',
};

const toneClass = (tag: TelemetryTag) => {
  if (tag === 'WARN') return 'text-error-700';
  if (tag === 'ESCROW') return 'text-accent-700';
  if (tag === 'SOLENOID' || tag === 'SENSOR') return 'text-warning-800';
  return 'text-primary';
};

interface ActivityTimelineProps {
  events: TelemetryEntry[];
  liveMode: boolean;
}

export const ActivityTimeline = ({ events, liveMode }: ActivityTimelineProps) => (
  <section className="rounded-xl border border-border bg-surface" aria-label="Dòng sự kiện">
    <div className="border-b border-border px-4 py-3">
      <h2 className="text-sm font-semibold text-primary">Dòng sự kiện</h2>
      <p className="mt-1 text-xs text-primary/70">
        {liveMode
          ? 'Chế độ Backend: đây là nhật ký thao tác và phản hồi API, không phải telemetry phần cứng.'
          : 'Chế độ mô phỏng: mọi sự kiện được đánh dấu là dữ liệu giả lập.'}
      </p>
    </div>
    {events.length === 0 ? (
      <p className="px-4 py-6 text-sm text-primary/70">Chưa có sự kiện.</p>
    ) : (
      <ol className="max-h-80 divide-y divide-border overflow-y-auto">
        {events.map((event) => (
          <li key={event.id} className="px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <time className="text-xs text-primary/60">{event.time}</time>
              <span className={`text-xs font-semibold ${toneClass(event.tag)}`}>{tagLabel[event.tag]}</span>
              {event.simulated && (
                <span className="rounded border border-border px-1.5 py-0.5 text-[11px] text-primary/70">Mô phỏng</span>
              )}
              {event.tag === 'WARN' && <span className="text-[11px] font-medium text-error-700">Lỗi</span>}
            </div>
            <p className="mt-1 text-sm text-primary">{event.text}</p>
            <details className="mt-1">
              <summary className="cursor-pointer text-xs text-primary/60">Chi tiết kỹ thuật</summary>
              <p className="mt-1 font-mono text-xs text-primary/70">
                {event.tag} · {event.simulated ? 'simulated' : 'session'} · {event.text}
              </p>
            </details>
          </li>
        ))}
      </ol>
    )}
  </section>
);
