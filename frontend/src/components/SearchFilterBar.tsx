import { Calendar, MapPin, RotateCcw, Search } from 'lucide-react';
import { formatPrice } from '../utils/eventVisuals';

export interface SearchFilterState {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: number;
  maxPrice: number;
}

interface SearchFilterBarProps {
  filters: SearchFilterState;
  priceCeil: number;
  hasActiveFilters: boolean;
  onChange: (next: SearchFilterState) => void;
  onReset: () => void;
}

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre'] as const;

export function SearchFilterBar({
  filters,
  priceCeil,
  hasActiveFilters,
  onChange,
  onReset,
}: SearchFilterBarProps) {
  const safeCeil = Math.max(priceCeil, 100);
  const clampedMin = Math.min(filters.minPrice, safeCeil);
  const clampedMax = Math.min(filters.maxPrice, safeCeil);
  const leftPercent = Math.round((clampedMin / safeCeil) * 100);
  const rightPercent = Math.round((clampedMax / safeCeil) * 100);

  const updateField = <K extends keyof SearchFilterState>(
    key: K,
    value: SearchFilterState[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section
      aria-label="Search and filter events"
      className="ticket-card p-5 sm:p-6 space-y-5"
    >
      {/* Top Row: Text Search + Date Range */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search by event name"
            value={filters.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="Search event name..."
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>

        <div className="relative">
          <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Filter by venue"
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="Filter by venue..."
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>

        <div className="relative">
          <Calendar className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => {
              const nextStart = e.target.value;
              const nextEnd =
                filters.endDate && nextStart && nextStart > filters.endDate
                  ? nextStart
                  : filters.endDate;
              onChange({ ...filters, startDate: nextStart, endDate: nextEnd });
            }}
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3 py-2.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>

        <div className="relative">
          <Calendar className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            aria-label="End date"
            min={filters.startDate || undefined}
            value={filters.endDate}
            onChange={(e) => {
              const nextEnd = e.target.value;
              const nextStart =
                filters.startDate && nextEnd && nextEnd < filters.startDate
                  ? nextEnd
                  : filters.startDate;
              onChange({ ...filters, startDate: nextStart, endDate: nextEnd });
            }}
            className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3 py-2.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>
      </div>

      {/* Category Pills + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const value = category === 'All' ? '' : category.toLowerCase();
            const isSelected = filters.category.toLowerCase() === value;

            return (
              <button
                key={category}
                type="button"
                onClick={() => updateField('category', value)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em] transition-all ${
                  isSelected
                    ? 'gradient-accent text-white shadow-glow'
                    : 'bg-[#0A0A0D] text-zinc-400 border border-[#23232D] hover:text-white hover:border-zinc-600'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white bg-[#0A0A0D] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#FF4D3D]" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Dual-Handle Price Range Slider (Reference Image 2 adapted to dark neon coral) */}
      <div className="pt-2 border-t border-[#23232D]/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="eyebrow-label">Price Range</span>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF4D3D]/15 text-[#FF8A7A] border border-[#FF4D3D]/35">
              Min price: {formatPrice(clampedMin)}
            </span>
            <span className="text-zinc-600 text-xs">—</span>
            <span className="px-3 py-1 rounded-full text-xs font-bold gradient-accent text-white shadow-glow">
              Max price: {formatPrice(clampedMax)}
            </span>
          </div>
        </div>

        <div className="relative h-7 flex items-center">
          {/* Base rail */}
          <div className="w-full h-1.5 rounded-full bg-[#23232D]" />

          {/* Active gradient fill */}
          <div
            className="absolute h-1.5 rounded-full gradient-accent pointer-events-none"
            style={{
              left: `${leftPercent}%`,
              right: `${Math.max(0, 100 - rightPercent)}%`,
            }}
          />

          <input
            type="range"
            aria-label="Minimum price"
            min={0}
            max={safeCeil}
            step={10}
            value={clampedMin}
            onChange={(e) => {
              const nextMin = Math.min(Number(e.target.value), clampedMax);
              updateField('minPrice', nextMin);
            }}
            className="dual-range-input absolute inset-0 w-full h-full z-20"
          />

          <input
            type="range"
            aria-label="Maximum price"
            min={0}
            max={safeCeil}
            step={10}
            value={clampedMax}
            onChange={(e) => {
              const nextMax = Math.max(Number(e.target.value), clampedMin);
              updateField('maxPrice', nextMax);
            }}
            className="dual-range-input absolute inset-0 w-full h-full z-30"
          />
        </div>

        <div className="flex justify-between text-[11px] text-zinc-500 mt-1">
          <span>{formatPrice(0)}</span>
          <span>{formatPrice(Math.round(safeCeil * 0.25))}</span>
          <span>{formatPrice(Math.round(safeCeil * 0.5))}</span>
          <span>{formatPrice(Math.round(safeCeil * 0.75))}</span>
          <span>{formatPrice(safeCeil)}</span>
        </div>
      </div>
    </section>
  );
}
