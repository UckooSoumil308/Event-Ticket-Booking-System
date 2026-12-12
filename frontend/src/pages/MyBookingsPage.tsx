import { AlertCircle, CheckCircle2, Ticket, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/bookings.api';
import { extractApiErrorMessage } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { BookingCard } from '../components/BookingCard';

type BookingFilterTab = 'all' | 'confirmed' | 'cancelled';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadBookings = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await bookingsApi.getMyBookings();
        if (!cancelled) {
          setBookings(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Failed to load your bookings.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadBookings();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancelBooking = useCallback(async (bookingId: string) => {
    try {
      const updated = await bookingsApi.cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: updated.status } : item
        )
      );
      setSuccessMessage('Booking cancelled. Tickets returned to availability.');
    } catch (err) {
      throw new Error(
        extractApiErrorMessage(err, 'Unable to cancel booking.')
      );
    }
  }, []);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    }),
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    if (activeTab === 'all') return bookings;
    return bookings.filter((b) => b.status === activeTab);
  }, [bookings, activeTab]);

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="eyebrow-label">Digital Passes</span>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold">
            My <span className="text-[#FF4D3D]">Bookings</span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em] transition-all ${
                  active
                    ? 'gradient-accent text-white shadow-glow'
                    : 'bg-[#141419] text-zinc-400 border border-[#23232D] hover:text-white'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Cancellation Success Banner */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-300"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {successMessage}
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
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

      {/* Loading Skeletons */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="ticket-card p-6 h-40 animate-pulse space-y-3"
            >
              <div className="h-4 w-24 rounded bg-[#23232D]" />
              <div className="h-6 w-1/2 rounded bg-[#23232D]" />
              <div className="h-4 w-2/3 rounded bg-[#23232D]" />
            </div>
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="ticket-card p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl gradient-accent mx-auto flex items-center justify-center shadow-glow">
            <Ticket className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            {bookings.length === 0
              ? 'No ticket passes yet'
              : `No ${activeTab} bookings`}
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {bookings.length === 0
              ? 'Explore upcoming concerts, conferences, sports finals, and theatre shows to claim your first pass.'
              : 'Switch tabs above to view your other ticket passes.'}
          </p>
          {bookings.length === 0 && (
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow"
            >
              Browse Events
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancelBooking}
            />
          ))}
        </div>
      )}
    </div>
  );
}
