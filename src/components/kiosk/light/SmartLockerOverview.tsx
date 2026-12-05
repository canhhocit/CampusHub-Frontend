import { colors } from './tokens';

interface StatusItem {
  label: string;
  value: number;
}

interface SmartLockerOverviewProps {
  stationName: string;
  location: string;
  modeLabel: string;
  items: StatusItem[];
}

export const SmartLockerOverview = ({ stationName, location, modeLabel, items }: SmartLockerOverviewProps) => (
  <section className="rounded-xl border bg-white p-4" style={{ borderColor: colors.border }} aria-label="Tóm tắt tủ">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{stationName}</h2>
        <p className="text-sm text-slate-500">{location}</p>
      </div>
      <span
        className="rounded-md px-2.5 py-1 text-xs font-semibold"
        style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background, color: colors.textPrimary }}
      >
        {modeLabel}
      </span>
    </div>
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-lg border px-3 py-2"
          style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background }}
        >
          <dt className="text-xs text-slate-500">{item.label}</dt>
          <dd className="text-lg font-semibold text-slate-900">{item.value}</dd>
        </div>
      ))}
    </dl>
  </section>
);
