interface OrderFiltersProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}

export function OrderFilters<T extends string>({ options, selected, onSelect }: OrderFiltersProps<T>) {
  return (
    <div role="group" aria-label="Lọc đơn hàng" className="grid grid-cols-2 w-full lg:w-auto lg:flex gap-0.5 bg-white border border-[#D8D6D0] p-0.5 text-xs font-medium overflow-x-auto">
      {options.map(({ value, label }) => (
        <button
          type="button"
          key={value}
          aria-pressed={value === selected}
          onClick={() => onSelect(value)}
          className={`px-1 lg:px-3 min-h-11 transition text-pretty ${
            value === selected ? 'bg-[#111111] text-white font-semibold' : 'text-[#5C5B57] hover:text-[#111111]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
