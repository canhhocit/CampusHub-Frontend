interface StatusItem {
  label: string;
  value: number;
}

interface LockerStatusSummaryProps {
  stationName: string;
  location: string;
  modeLabel: string;
  items: StatusItem[];
}

export const LockerStatusSummary = ({ stationName, location, modeLabel, items }: LockerStatusSummaryProps) => (
  <section className="rounded-xl border border-border bg-surface p-4" aria-label="Tóm tắt tủ">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-primary">{stationName}</h2>
        <p className="text-sm text-primary/70">{location}</p>
      </div>
      <span className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-semibold text-primary">
        {modeLabel}
      </span>
    </div>
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-border bg-background px-3 py-2">
          <dt className="text-xs text-primary/70">{item.label}</dt>
          <dd className="text-lg font-semibold text-primary">{item.value}</dd>
        </div>
      ))}
    </dl>
  </section>
);
