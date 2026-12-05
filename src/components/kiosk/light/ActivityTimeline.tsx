import type { TelemetryEntry, TelemetryTag } from '../../../types/locker/simulation';
import { colors } from './tokens';

const tagLabel: Record<TelemetryTag, string> = {
  API: 'API',
  SENSOR: 'Cảm biến',
  SOLENOID: 'Chốt cửa',
  REED: 'Cửa',
  ESCROW: 'Ký quỹ',
  WARN: 'Cảnh báo',
};

const getTagColors = (tag: TelemetryTag) => {
  switch (tag) {
    case 'WARN':
      return { text: 'text-rose-700', bg: 'bg-rose-50', border: colors.error };
    case 'ESCROW':
      return { text: 'text-indigo-700', bg: 'bg-indigo-50', border: colors.accent };
    case 'SOLENOID':
    case 'SENSOR':
      return { text: 'text-amber-800', bg: 'bg-amber-50', border: colors.warning };
    default:
      return { text: 'text-slate-700', bg: 'bg-white', border: colors.border };
  }
};

interface ActivityTimelineProps {
  events: TelemetryEntry[];
  liveMode: boolean;
}

export const ActivityTimeline = ({ events, liveMode }: ActivityTimelineProps) => (
  <section className="rounded-xl border bg-white" style={{ borderColor: colors.border }} aria-label="Dòng sự kiện">
    <div className="border-b border-slate-100 px-4 py-3">
      <h2 className="text-sm font-semibold text-slate-900">Dòng sự kiện</h2>
      <p className="mt-1 text-xs text-slate-500">
        {liveMode
          ? 'Chế độ Backend: đây là nhật ký thao tác và phản hồi API, không phải telemetry phần cứng.'
          : 'Chế độ mô phỏng: mọi sự kiện được đánh dấu là dữ liệu giả lập.'}
      </p>
    </div>

    {events.length === 0 ? (
      <p className="px-4 py-6 text-sm text-slate-500">Chưa có sự kiện.</p>
    ) : (
      <ol className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
        {events.map((event) => {
          const tagColors = getTagColors(event.tag);
          return (
            <li key={event.id} className="px-4 py-3.5 hover:bg-slate-50 transition-colors">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <time className="text-xs text-slate-500">{event.time}</time>
                <span className={`text-xs font-semibold ${tagColors.text}`}>
                  {tagLabel[event.tag]}
                </span>
                {event.simulated && (
                  <span
                    className="rounded border px-1.5 py-0.5 text-[11px]"
                    style={{ border: `1px solid ${colors.border}`, color: colors.textSecondary }}
                  >
                    Mô phỏng
                  </span>
                )}
                {event.tag === 'WARN' && <span className="text-[11px] font-medium text-rose-700">Lỗi</span>}
              </div>
              <p className="mt-1 text-sm text-slate-800">{event.text}</p>
              <details className="mt-1.5">
                <summary className="cursor-pointer text-xs text-slate-500 hover:text-slate-700">
                  Chi tiết kỹ thuật
                </summary>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {event.tag} · {event.simulated ? 'simulated' : 'session'} · {event.text}
                </p>
              </details>
            </li>
          );
        })}
      </ol>
    )}
  </section>
);