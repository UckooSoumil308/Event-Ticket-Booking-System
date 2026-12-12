import {
  AlertCircle,
  ArrowRight,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { extractApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import type { Event, SearchEventsParams } from '../api/types';
import { EventCard } from '../components/EventCard';
import { FaqSection } from '../components/FaqSection';
import {
  SearchFilterBar,
  type SearchFilterState,
  type ThemePreset,
} from '../components/SearchFilterBar';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  formatPrice,
  formatTime,
  getCategoryVisual,
  isEventPast,
} from '../utils/eventVisuals';

type SortOption =
  | 'soonest'
  | 'price-asc'
  | 'price-desc'
  | 'seats-desc'
  | 'trending';

const DEFAULT_PRICE_CEIL = 2000;

const createInitialFilters = (priceCeil: number): SearchFilterState => ({
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: 0,
  maxPrice: priceCeil,
});

function splitHeadline(text: string): { lead: string; highlight: string } {
  const words = text.trim().split(/\s+/);
  if (words.length <= 1) {
    return { lead: '', highlight: text };
  }
  const splitIndex = Math.max(1, words.length - 2);
  return {
    lead: words.slice(0, splitIndex).join(' '),
    highlight: words.slice(splitIndex).join(' '),
  };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [allUpcoming, setAllUpcoming] = useState<Event[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [priceCeil, setPriceCeil] = useState<number>(DEFAULT_PRICE_CEIL);
  const [filters, setFilters] = useState<SearchFilterState>(() =>
    createInitialFilters(DEFAULT_PRICE_CEIL)
  );
  const [activeThemeId, setActiveThemeId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('soonest');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [heroFallback, setHeroFallback] = useState<boolean>(false);
  const [heroImageHidden, setHeroImageHidden] = useState<boolean>(false);

  const hasActiveFilters = useMemo(
    () =>
      filters.name.trim() !== '' ||
      filters.venue.trim() !== '' ||
      filters.category !== '' ||
      filters.startDate !== '' ||
      filters.endDate !== '' ||
      filters.minPrice > 0 ||
      filters.maxPrice < priceCeil,
    [filters, priceCeil]
  );

  // Initial load of all upcoming events to establish hero showcase & max price slider bound
  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      try {
        const upcoming = await eventsApi.getUpcomingEvents();
        if (cancelled) return;

        const maxEventPrice = upcoming.reduce(
          (max, ev) => Math.max(max, ev.ticketPrice),
          0
        );
        const computedCeil = Math.max(
          DEFAULT_PRICE_CEIL,
          Math.ceil(maxEventPrice / 100) * 100
        );

        setAllUpcoming(upcoming);
        setEvents(upcoming);
        setPriceCeil(computedCeil);
        setFilters((prev) => ({
          ...prev,
          maxPrice:
            prev.maxPrice === DEFAULT_PRICE_CEIL ? computedCeil : prev.maxPrice,
        }));
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load upcoming events.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced search when filters change
  useEffect(() => {
    if (!hasActiveFilters) {
      setEvents(allUpcoming);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params: SearchEventsParams = {};
        if (filters.name.trim()) params.name = filters.name.trim();
        if (filters.venue.trim()) params.venue = filters.venue.trim();
        if (filters.category) params.category = filters.category;
        if (filters.startDate) {
          params.startDate = new Date(`${filters.startDate}T00:00:00.000`).toISOString();
        }
        if (filters.endDate) {
          params.endDate = new Date(`${filters.endDate}T23:59:59.999`).toISOString();
        }
        if (filters.minPrice > 0) params.minPrice = filters.minPrice;
        if (filters.maxPrice < priceCeil) params.maxPrice = filters.maxPrice;

        const matched = await eventsApi.searchEvents(params);
        if (!cancelled) {
          setEvents(matched);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to search events.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, hasActiveFilters, allUpcoming, priceCeil]);

  const handleReset = useCallback(() => {
    setActiveThemeId(null);
    setSortBy('soonest');
    setFilters(createInitialFilters(priceCeil));
  }, [priceCeil]);

  const handleApplyTheme = useCallback(
    (theme: ThemePreset | null) => {
      if (!theme) {
        setActiveThemeId(null);
        return;
      }
      setActiveThemeId(theme.id);
      setFilters({
        ...createInitialFilters(priceCeil),
        ...theme.apply(priceCeil),
      });
    },
    [priceCeil]
  );

  const sortedEvents = useMemo(() => {
    const list = [...events];
    switch (sortBy) {
      case 'price-asc':
        return list.sort((a, b) => a.ticketPrice - b.ticketPrice);
      case 'price-desc':
        return list.sort((a, b) => b.ticketPrice - a.ticketPrice);
      case 'seats-desc':
        return list.sort((a, b) => b.seatsAvailable - a.seatsAvailable);
      case 'trending':
        return list.sort((a, b) => a.seatsAvailable - b.seatsAvailable);
      case 'soonest':
      default:
        return list.sort(
          (a, b) =>
            new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
        );
    }
  }, [events, sortBy]);

  // Fallback theme-based recommendations when exact search yields 0 matches
  const fallbackRecommendations = useMemo(() => {
    if (events.length > 0 || allUpcoming.length === 0) return [];
    const targetCategory = filters.category.toLowerCase();
    const sameCategory = targetCategory
      ? allUpcoming.filter(
          (ev) => ev.category.toLowerCase() === targetCategory
        )
      : [];
    const pool = sameCategory.length > 0 ? sameCategory : allUpcoming;
    return pool.slice(0, 3);
  }, [events.length, allUpcoming, filters.category]);

  const featuredEvent = useMemo(
    () =>
      allUpcoming.find((ev) => !isEventPast(ev.dateTime) && ev.seatsAvailable > 0) ??
      allUpcoming[0] ??
      null,
    [allUpcoming]
  );

  const heroVisual = getCategoryVisual(featuredEvent?.category ?? 'concert');
  const heroImageUrl =
    !heroFallback && featuredEvent?.imageUrl?.trim()
      ? featuredEvent.imageUrl.trim()
      : heroVisual.imageUrl;
  const heroHeadline = splitHeadline(
    featuredEvent?.name ?? 'The True Magic of Eternal Beats'
  );

  return (
    <div className="space-y-10">
      {/* Reference Image 1 Hero Showcase */}
      <section className="relative rounded-3xl overflow-hidden border border-[#23232D] min-h-[340px] sm:min-h-[400px] flex items-end">
        <div
          className="absolute inset-0"
          style={{ background: heroVisual.gradient }}
        >
          {!heroImageHidden && (
            <img
              src={heroImageUrl}
              alt={featuredEvent?.name ?? 'Featured Concert'}
              onError={() => {
                if (!heroFallback && featuredEvent?.imageUrl?.trim()) {
                  setHeroFallback(true);
                } else {
                  setHeroImageHidden(true);
                }
              }}
              className="w-full h-full object-cover opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0D] via-[#0A0A0D]/55 to-[#0A0A0D]/30" />
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-40 blur-[100px]"
            style={{
              background:
                'radial-gradient(circle, #FF4D3D 0%, #E94057 50%, transparent 75%)',
            }}
          />
        </div>

        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <span className="eyebrow-label">
              {featuredEvent ? `Featured ${featuredEvent.category}` : 'Live Experiences'}
            </span>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.06] tracking-tight">
              {heroHeadline.lead && <>{heroHeadline.lead} </>}
              <span className="text-[#FF4D3D]">{heroHeadline.highlight}</span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-300 max-w-xl">
              {featuredEvent
                ? `Experience ${featuredEvent.name} live at ${featuredEvent.venue}. Grab your seats before they sell out — tickets starting at ${formatPrice(featuredEvent.ticketPrice)}.`
                : 'Reserve front-row concert passes, arena finals, tech summits, and theatre nights with instant confirmation.'}
            </p>

            {featuredEvent && (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={
                    featuredEvent.seatsAvailable === 0 ||
                    isEventPast(featuredEvent.dateTime)
                  }
                  onClick={() =>
                    navigate(`/events/${featuredEvent.id}/book`, {
                      state: { event: featuredEvent },
                    })
                  }
                  className="inline-flex items-center gap-2.5 rounded-full gradient-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-glow hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <Ticket className="w-4 h-4" />
                  Get Tickets
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-zinc-300 bg-[#0A0A0D]/70 border border-white/10 px-3.5 py-2 rounded-full">
                  {featuredEvent.seatsAvailable} seats remaining
                </span>
              </div>
            )}
          </div>

          {featuredEvent && (
            <div className="lg:col-span-4 lg:text-right space-y-3 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-8">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                  Date
                </p>
                <p className="font-display font-bold text-sm sm:text-base text-white inline-flex lg:justify-end items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#FF4D3D]" />
                  {formatDate(featuredEvent.dateTime)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                  Time
                </p>
                <p className="font-display font-bold text-sm sm:text-base text-white">
                  {formatTime(featuredEvent.dateTime)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-400">
                  Location
                </p>
                <p className="font-display font-bold text-sm sm:text-base text-white inline-flex lg:justify-end items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FF4D3D]" />
                  {featuredEvent.venue}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Search & Theme Recommendation Section */}
      <SearchFilterBar
        filters={filters}
        allEvents={allUpcoming}
        priceCeil={priceCeil}
        hasActiveFilters={hasActiveFilters}
        activeThemeId={activeThemeId}
        onChange={setFilters}
        onApplyTheme={handleApplyTheme}
        onSelectEvent={(ev) =>
          navigate(`/events/${ev.id}/book`, { state: { event: ev } })
        }
        onReset={handleReset}
      />

      {/* Upcoming Events Grid Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow-label">Upcoming Events</span>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold">
            Get Ready for <span className="text-[#FF4D3D]">the Next Show</span>
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!loading && events.length > 1 && (
            <select
              aria-label="Sort events"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full bg-[#141419] border border-[#23232D] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 focus:outline-none focus:border-[#FF4D3D]"
            >
              <option value="soonest">Sort: Soonest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="seats-desc">Most Seats Available</option>
              <option value="trending">Trending (Limited Seats)</option>
            </select>
          )}
          {!loading && (
            <p className="text-xs text-zinc-400">
              Showing <span className="text-white font-semibold">{events.length}</span>{' '}
              {events.length === 1 ? 'event' : 'events'}
            </p>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#141419] hover:bg-[#1E1E26] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF4D3D]" />
              Manage in Admin Studio
            </Link>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 p-4 text-sm text-[#FF8A7A]"
        >
          <AlertCircle className="w-5 h-5 text-[#FF4D3D] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="ticket-card overflow-hidden animate-pulse h-[370px]"
            >
              <div className="h-44 bg-[#1E1E26]" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 rounded bg-[#23232D]" />
                <div className="h-3.5 w-1/2 rounded bg-[#23232D]" />
                <div className="h-3.5 w-2/3 rounded bg-[#23232D]" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="space-y-8">
          <div className="ticket-card p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl gradient-accent mx-auto flex items-center justify-center shadow-glow">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h3 className="font-display text-xl font-bold text-white">
              No exact matches found
            </h3>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Try switching themes, clearing the search query, or check out our recommendations below.'
                : 'No upcoming events are scheduled yet. Check back soon for new shows!'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-full gradient-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow"
              >
                Reset Filters
              </button>
            )}
          </div>

          {fallbackRecommendations.length > 0 && (
            <div className="space-y-4">
              <div>
                <span className="eyebrow-label">Recommended For You</span>
                <h3 className="mt-1.5 font-display text-xl font-bold text-white">
                  You Might Also <span className="text-[#FF4D3D]">Love</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {fallbackRecommendations.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}

      {/* FAQ Accordion Section (Reference Image 1) */}
      <FaqSection />
    </div>
  );
}
