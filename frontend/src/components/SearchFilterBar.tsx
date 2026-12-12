import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Drama,
  Flame,
  MapPin,
  Mic2,
  Music2,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { Event } from '../api/types';
import { formatDate, formatPrice } from '../utils/eventVisuals';

export interface SearchFilterState {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: number;
  maxPrice: number;
}

export interface ThemePreset {
  id: string;
  label: string;
  tagline: string;
  icon: LucideIcon;
  apply: (priceCeil: number) => Partial<SearchFilterState>;
}

const getWeekendRange = (): { startDate: string; endDate: string } => {
  const now = new Date();
  const day = now.getDay();
  const daysToFriday = day === 0 ? 5 : day <= 5 ? 5 - day : 0;
  const start = new Date(now);
  start.setDate(now.getDate() + daysToFriday);
  const end = new Date(start);
  end.setDate(start.getDate() + (day === 6 ? 1 : day === 0 ? 0 : 2));
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { startDate: fmt(start), endDate: fmt(end) };
};

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'electric-concerts',
    label: 'Electric Concerts',
    tagline: 'Live beats & arenas',
    icon: Music2,
    apply: () => ({ category: 'concert' }),
  },
  {
    id: 'this-weekend',
    label: 'This Weekend',
    tagline: 'Fri – Sun lineup',
    icon: Flame,
    apply: () => getWeekendRange(),
  },
  {
    id: 'budget-picks',
    label: 'Budget Picks',
    tagline: 'Best value seats',
    icon: Tag,
    apply: (priceCeil) => ({
      minPrice: 0,
      maxPrice: Math.max(100, Math.round((priceCeil * 0.35) / 10) * 10),
    }),
  },
  {
    id: 'vip-premium',
    label: 'VIP & Premium',
    tagline: 'Signature experiences',
    icon: Sparkles,
    apply: (priceCeil) => ({
      minPrice: Math.round((priceCeil * 0.45) / 10) * 10,
      maxPrice: priceCeil,
    }),
  },
  {
    id: 'matchday',
    label: 'Matchday Energy',
    tagline: 'Stadium showdowns',
    icon: Trophy,
    apply: () => ({ category: 'sports' }),
  },
  {
    id: 'stage-drama',
    label: 'Stage & Drama',
    tagline: 'Theatre & musicals',
    icon: Drama,
    apply: () => ({ category: 'theatre' }),
  },
  {
    id: 'tech-summits',
    label: 'Tech & Summits',
    tagline: 'Keynotes & expos',
    icon: Mic2,
    apply: () => ({ category: 'conference' }),
  },
];

interface SearchFilterBarProps {
  filters: SearchFilterState;
  allEvents: Event[];
  priceCeil: number;
  hasActiveFilters: boolean;
  activeThemeId: string | null;
  onChange: (next: SearchFilterState) => void;
  onApplyTheme: (theme: ThemePreset | null) => void;
  onSelectEvent?: (event: Event) => void;
  onReset: () => void;
}

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre'] as const;

export function SearchFilterBar({
  filters,
  allEvents,
  priceCeil,
  hasActiveFilters,
  activeThemeId,
  onChange,
  onApplyTheme,
  onSelectEvent,
  onReset,
}: SearchFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const blurTimeoutRef = useRef<number | null>(null);

  const safeCeil = Math.max(priceCeil, 100);
  const clampedMin = Math.min(filters.minPrice, safeCeil);
  const clampedMax = Math.min(filters.maxPrice, safeCeil);
  const leftPercent = Math.round((clampedMin / safeCeil) * 100);
  const rightPercent = Math.round((clampedMax / safeCeil) * 100);

  const updateField = <K extends keyof SearchFilterState>(
    key: K,
    value: SearchFilterState[K]
  ) => {
    onApplyTheme(null);
    onChange({ ...filters, [key]: value });
  };

  const suggestions = useMemo(() => {
    const q = filters.name.trim().toLowerCase();
    if (!q) return allEvents.slice(0, 4);
    return allEvents
      .filter(
        (ev) =>
          ev.name.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.eventCode.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [allEvents, filters.name]);

  const handleFocus = () => {
    if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current);
    setSuggestionsOpen(true);
  };

  const handleBlur = () => {
    blurTimeoutRef.current = window.setTimeout(() => {
      setSuggestionsOpen(false);
    }, 180);
  };

  return (
    <section
      aria-label="Search and filter events"
      className="ticket-card p-5 sm:p-6 space-y-5"
    >
      {/* Smart Unified Search Bar with Autocomplete Dropdown */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#FF4D3D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search by event name"
            value={filters.name}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onChange={(e) => {
              updateField('name', e.target.value);
              setSuggestionsOpen(true);
            }}
            placeholder="Search events, artists, venues, or vibes..."
            className="w-full rounded-2xl bg-[#0A0A0D] border border-[#23232D] pl-11 pr-10 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4D3D] focus:ring-1 focus:ring-[#FF4D3D]/50 transition-all"
          />
          {filters.name && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => updateField('name', '')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {suggestionsOpen && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Recommended search matches"
              className="absolute z-40 left-0 right-0 mt-2 rounded-2xl bg-[#141419] border border-[#23232D] shadow-2xl p-2 space-y-1"
            >
              <p className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#FF4D3D]" />
                {filters.name.trim() ? 'Matching Events' : 'Trending Recommendations'}
              </p>
              {suggestions.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  role="option"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setSuggestionsOpen(false);
                    if (onSelectEvent) {
                      onSelectEvent(ev);
                    } else {
                      updateField('name', ev.name);
                    }
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-white/5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {ev.name}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {ev.venue} &bull; {formatDate(ev.dateTime)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#FF4D3D]">
                      {formatPrice(ev.ticketPrice)}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {ev.category}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative lg:w-64">
          <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Filter by venue"
            value={filters.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="Filter by venue or city..."
            className="w-full rounded-2xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3.5 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#0A0A0D] hover:bg-[#1A1A22] border border-[#23232D] hover:border-[#FF4D3D]/40 px-4 py-3 text-xs font-semibold text-zinc-200 transition-colors shrink-0"
        >
          Filters
          {showAdvanced ? (
            <ChevronUp className="w-4 h-4 text-[#FF4D3D]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#FF4D3D]" />
          )}
        </button>
      </div>

      {/* Theme-Based Recommendations Row */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="eyebrow-label">Discover by Theme</span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-zinc-300 hover:text-white bg-[#0A0A0D] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-[#FF4D3D]" />
              Reset All
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {THEME_PRESETS.map((theme) => {
            const Icon = theme.icon;
            const isSelected = activeThemeId === theme.id;

            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onApplyTheme(isSelected ? null : theme)}
                className={`group flex items-center gap-2 px-3.5 py-2 rounded-2xl text-left shrink-0 transition-all border ${
                  isSelected
                    ? 'gradient-accent text-white border-[#FF8A7A] shadow-glow'
                    : 'bg-[#0A0A0D] text-zinc-300 border-[#23232D] hover:border-[#FF4D3D]/50 hover:text-white'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[#141419] text-[#FF4D3D] group-hover:bg-[#FF4D3D]/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight whitespace-nowrap">
                    {theme.label}
                  </p>
                  <p
                    className={`text-[10px] leading-tight whitespace-nowrap ${
                      isSelected ? 'text-white/80' : 'text-zinc-500'
                    }`}
                  >
                    {theme.tagline}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {CATEGORIES.map((category) => {
          const value = category === 'All' ? '' : category.toLowerCase();
          const isSelected = filters.category.toLowerCase() === value;

          return (
            <button
              key={category}
              type="button"
              onClick={() => updateField('category', value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em] transition-all ${
                isSelected
                  ? 'bg-[#FF4D3D]/15 text-[#FF8A7A] border border-[#FF4D3D]/50'
                  : 'bg-[#0A0A0D] text-zinc-400 border border-[#23232D] hover:text-white hover:border-zinc-600'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Expandable Advanced Filters */}
      {showAdvanced && (
        <div className="pt-4 border-t border-[#23232D]/80 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                  onApplyTheme(null);
                  onChange({
                    ...filters,
                    startDate: nextStart,
                    endDate: nextEnd,
                  });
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
                  onApplyTheme(null);
                  onChange({
                    ...filters,
                    startDate: nextStart,
                    endDate: nextEnd,
                  });
                }}
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-3 py-2.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-[#FF4D3D] transition-colors"
              />
            </div>
          </div>

          <div>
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
              <div className="w-full h-1.5 rounded-full bg-[#23232D]" />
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
        </div>
      )}
    </section>
  );
}
