import {
  AlertCircle,
  Armchair,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
  Radio,
  Search,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { extractApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import type { Event, ImportLiveEventsResult } from '../api/types';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { DeleteEventModal } from '../components/admin/DeleteEventModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { ImportLiveEventsModal } from '../components/admin/ImportLiveEventsModal';
import {
  formatDate,
  formatPrice,
  formatTime,
  isEventPast,
} from '../utils/eventVisuals';

export function AdminStudioPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    event: Event | null;
  }>({ open: false, event: null });
  const [addSeatsTarget, setAddSeatsTarget] = useState<Event | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const upcoming = await eventsApi.getUpcomingEvents();
        if (!cancelled) {
          setEvents(upcoming);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load events.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = useMemo(() => {
    const totalEvents = events.length;
    const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);
    const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;
    return { totalEvents, totalSeats, soldOutCount };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.name.toLowerCase().includes(q) ||
        ev.eventCode.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
    );
  }, [events, query]);

  const sortEventsAsc = (list: Event[]): Event[] =>
    [...list].sort(
      (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
    );

  const handleSavedEvent = (saved: Event, isEdit: boolean) => {
    if (isEventPast(saved.dateTime)) {
      // Remove if admin moved the event into the past since list shows upcoming
      setEvents((prev) => prev.filter((ev) => ev.id !== saved.id));
    } else if (isEdit) {
      setEvents((prev) =>
        sortEventsAsc(prev.map((ev) => (ev.id === saved.id ? saved : ev)))
      );
    } else {
      setEvents((prev) => sortEventsAsc([...prev, saved]));
    }
    setFeedback(
      isEdit
        ? `Updated "${saved.name}" (${saved.eventCode}).`
        : `Created "${saved.name}" (${saved.eventCode}).`
    );
  };

  const handleSeatsUpdated = (updated: Event) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updated.id ? updated : ev))
    );
    setFeedback(
      `Updated "${updated.name}" — ${updated.seatsAvailable} seats now available.`
    );
  };

  const handleEventDeleted = (deletedId: string) => {
    const target = events.find((ev) => ev.id === deletedId);
    setEvents((prev) => prev.filter((ev) => ev.id !== deletedId));
    setFeedback(
      target
        ? `Deleted "${target.name}" (${target.eventCode}).`
        : 'Event deleted successfully.'
    );
  };

  const handleLiveImported = (result: ImportLiveEventsResult) => {
    if (result.events.length > 0) {
      setEvents((prev) => {
        const existingIds = new Set(prev.map((ev) => ev.id));
        const newOnes = result.events.filter((ev) => !existingIds.has(ev.id));
        return sortEventsAsc([...prev, ...newOnes]);
      });
    }
    setFeedback(
      `Imported ${result.importedCount} live events (${result.skippedCount} duplicates skipped).`
    );
  };

  const seatBadgeClasses = (seats: number): string => {
    if (seats === 0) {
      return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
    }
    if (seats <= 10) {
      return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    }
    return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="eyebrow-label">Admin Studio</span>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
            Manage <span className="text-[#FF4D3D]">Live Events</span>
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Create shows, update schedules or pricing, boost seat inventory, and
            curate the lineup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141419] hover:bg-[#1E1E26] border border-[#23232D] hover:border-[#FF4D3D]/50 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white transition-all"
          >
            <Radio className="w-4 h-4 text-[#FF4D3D]" />
            Sync Live Events
          </button>

          <button
            type="button"
            onClick={() => setFormModalState({ open: true, event: null })}
            className="inline-flex items-center justify-center gap-2 rounded-full gradient-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-glow hover:opacity-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Event inventory KPIs"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="ticket-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400">
              Total Upcoming Events
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white">
              {kpis.totalEvents}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#FF4D3D]/15 border border-[#FF4D3D]/35 flex items-center justify-center">
            <Calendar className="w-5 h-5 text-[#FF4D3D]" />
          </div>
        </div>

        <div className="ticket-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400">
              Total Available Seats
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white">
              {kpis.totalSeats.toLocaleString()}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl gradient-accent flex items-center justify-center shadow-glow">
            <Ticket className="w-5 h-5 text-white" />
          </div>
        </div>

        <div className="ticket-card p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400">
              Sold Out Events
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white">
              {kpis.soldOutCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center">
            <Armchair className="w-5 h-5 text-rose-400" />
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-300"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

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

      {/* Quick Client-Side Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Filter admin events"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Quick filter by name, code, or venue..."
            className="w-full rounded-xl bg-[#141419] border border-[#23232D] pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4D3D] transition-colors"
          />
        </div>
        {!loading && (
          <p className="text-xs text-zinc-400">
            Showing <span className="text-white font-semibold">{filteredEvents.length}</span>{' '}
            of {events.length} upcoming events
          </p>
        )}
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="ticket-card p-6 space-y-4 animate-pulse">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-14 rounded-xl bg-[#1E1E26] w-full"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="ticket-card p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl gradient-accent mx-auto flex items-center justify-center shadow-glow">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            No upcoming events yet — create your first show
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Publish a concert, conference, sports match, or theatre production to
            make tickets available to fans.
          </p>
          <button
            type="button"
            onClick={() => setFormModalState({ open: true, event: null })}
            className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="ticket-card p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-white">
            No events match &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-semibold text-[#FF4D3D] hover:underline"
          >
            Clear search
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Management Table */}
          <div className="hidden lg:block ticket-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#23232D] text-[11px] uppercase tracking-[0.14em] text-zinc-400 bg-[#101015]">
                    <th className="py-3.5 px-5 font-semibold">Event</th>
                    <th className="py-3.5 px-4 font-semibold">Category</th>
                    <th className="py-3.5 px-4 font-semibold">Venue</th>
                    <th className="py-3.5 px-4 font-semibold">Date &amp; Time</th>
                    <th className="py-3.5 px-4 font-semibold">Price</th>
                    <th className="py-3.5 px-4 font-semibold">Seats</th>
                    <th className="py-3.5 px-5 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#23232D]/80 text-sm">
                  {filteredEvents.map((ev) => (
                    <tr
                      key={ev.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#0A0A0D] border border-[#23232D] text-zinc-300">
                            {ev.eventCode}
                          </span>
                          <p className="font-display font-bold text-white">
                            {ev.name}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#0A0A0D] border border-[#23232D] text-zinc-300">
                          {ev.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-zinc-300">{ev.venue}</td>
                      <td className="py-4 px-4 text-zinc-300 whitespace-nowrap">
                        <p>{formatDate(ev.dateTime)}</p>
                        <p className="text-xs text-zinc-500">
                          {formatTime(ev.dateTime)}
                        </p>
                      </td>
                      <td className="py-4 px-4 font-display font-bold text-white">
                        {formatPrice(ev.ticketPrice)}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${seatBadgeClasses(ev.seatsAvailable)}`}
                        >
                          {ev.seatsAvailable}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddSeatsTarget(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#FF4D3D]/15 hover:bg-[#FF4D3D]/25 border border-[#FF4D3D]/35 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#FF4D3D]" />
                            Add Seats
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFormModalState({ open: true, event: ev })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-zinc-200 bg-[#0A0A0D] hover:bg-[#1E1E26] border border-[#23232D] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card List */}
          <div className="lg:hidden space-y-4">
            {filteredEvents.map((ev) => (
              <article key={ev.id} className="ticket-card overflow-hidden">
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#0A0A0D] border border-[#23232D] text-zinc-300">
                      {ev.eventCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${seatBadgeClasses(ev.seatsAvailable)}`}
                    >
                      {ev.seatsAvailable} seats
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {ev.name}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      {ev.category} &bull; {ev.venue}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {formatDate(ev.dateTime)} &bull; {formatTime(ev.dateTime)}
                    </p>
                  </div>
                </div>

                <div className="ticket-perforation" />

                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-lg font-extrabold text-white">
                    {formatPrice(ev.ticketPrice)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAddSeatsTarget(ev)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-[#FF4D3D]/15 border border-[#FF4D3D]/35"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#FF4D3D]" />
                      Add Seats
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormModalState({ open: true, event: ev })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-zinc-200 bg-[#0A0A0D] border border-[#23232D]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/35"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Modals */}
      {formModalState.open && (
        <EventFormModal
          event={formModalState.event}
          onClose={() => setFormModalState({ open: false, event: null })}
          onSaved={handleSavedEvent}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          event={addSeatsTarget}
          onClose={() => setAddSeatsTarget(null)}
          onUpdated={handleSeatsUpdated}
        />
      )}

      {deleteTarget && (
        <DeleteEventModal
          event={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleEventDeleted}
        />
      )}

      {importModalOpen && (
        <ImportLiveEventsModal
          onClose={() => setImportModalOpen(false)}
          onImported={handleLiveImported}
        />
      )}
    </div>
  );
}
