import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  Loader2,
  MapPin,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { BookingWithEvent } from '../api/types';
import { downloadEventCalendar } from '../utils/calendarExport';
import {
  formatDate,
  formatDateTime,
  formatPrice,
  formatTime,
  isEventPast,
} from '../utils/eventVisuals';
import { ETicketModal } from './ETicketModal';
import { TicketPassModal } from './TicketPassModal';

interface BookingCardProps {
  booking: BookingWithEvent;
  onCancel: (bookingId: string) => Promise<void>;
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [showETicket, setShowETicket] = useState(false);

  const event = booking.event;
  const isConfirmed = booking.status === 'confirmed';
  const eventStarted = event ? isEventPast(event.dateTime) : true;
  const canCancel = isConfirmed && event !== null && !eventStarted;

  const handleConfirmCancel = async () => {
    setCancelError(null);
    setCancelling(true);
    try {
      await onCancel(booking.id);
      setConfirming(false);
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Unable to cancel booking.'
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <article className="ticket-card overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isConfirmed
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                  : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
              }`}
            >
              {booking.status}
            </span>

            {event ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#0A0A0D] border border-[#23232D] text-zinc-300">
                {event.eventCode}
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-zinc-900 border border-zinc-700 text-zinc-400">
                Removed Event
              </span>
            )}
          </div>

          <h3 className="font-display text-xl font-bold text-white">
            {event ? event.name : 'Event No Longer Available'}
          </h3>

          {event ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {formatDate(event.dateTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {formatTime(event.dateTime)}
              </span>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              This event was removed by an organizer after your booking.
            </p>
          )}
        </div>

        <div className="md:text-right shrink-0">
          <p className="font-display text-2xl font-extrabold text-white">
            {formatPrice(booking.totalPrice)}
          </p>
          <p className="inline-flex items-center gap-1 text-xs text-zinc-400 mt-0.5">
            <Ticket className="w-3.5 h-3.5 text-[#FF4D3D]" />
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
      </div>

      {/* Ticket Stub Perforation */}
      <div className="ticket-perforation" />

      <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-zinc-500 space-y-0.5">
          <p>
            Booked on{' '}
            <span className="text-zinc-300">{formatDateTime(booking.bookedAt)}</span>
          </p>
          <p className="font-mono text-[11px] text-zinc-600">
            Pass ID: {booking.id}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isConfirmed && event !== null && (
            <>
              <button
                type="button"
                onClick={() => setShowETicket(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white gradient-accent shadow-glow hover:opacity-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Download Ticket
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadEventCalendar({
                    bookingId: booking.id,
                    eventCode: event.eventCode,
                    name: event.name,
                    venue: event.venue,
                    dateTime: event.dateTime,
                    tickets: booking.tickets,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-zinc-200 bg-[#0A0A0D] hover:bg-[#1E1E26] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#FF4D3D]" />
                Add to Calendar
              </button>
            </>
          )}

          {isConfirmed && (
            <button
              type="button"
              onClick={() => setShowPass(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-zinc-200 bg-[#0A0A0D] hover:bg-[#1E1E26] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
            >
              <Ticket className="w-3.5 h-3.5 text-[#FF4D3D]" />
              View Ticket
            </button>
          )}

          {canCancel && !confirming && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancel Booking
            </button>
          )}

          {isConfirmed && event !== null && eventStarted && (
            <span className="text-[11px] font-medium text-zinc-500">
              Event already started — cancellation closed
            </span>
          )}
        </div>
      </div>

      {/* Inline Confirmation Prompt */}
      {confirming && (
        <div className="px-5 sm:px-6 pb-5 pt-1">
          <div className="rounded-xl bg-[#0A0A0D] border border-rose-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-white">
                Cancel this booking for {booking.tickets}{' '}
                {booking.tickets === 1 ? 'ticket' : 'tickets'}?
              </p>
              <p className="text-[11px] text-zinc-400">
                Your seats will be immediately released back to event availability.
              </p>
              {cancelError && (
                <p className="inline-flex items-center gap-1 text-xs text-[#FF8A7A] pt-1">
                  <AlertCircle className="w-3.5 h-3.5 text-[#FF4D3D]" />
                  {cancelError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => {
                  setConfirming(false);
                  setCancelError(null);
                }}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-300 bg-[#141419] border border-[#23232D] hover:text-white transition-colors"
              >
                Keep Pass
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 transition-colors"
              >
                {cancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  'Confirm Cancellation'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {showPass && (
        <TicketPassModal
          pass={{
            bookingId: booking.id,
            tickets: booking.tickets,
            totalPrice: booking.totalPrice,
            bookedAt: booking.bookedAt,
            status: booking.status,
            event,
          }}
          onClose={() => setShowPass(false)}
          showNavigationActions={false}
        />
      )}

      {showETicket && event !== null && (
        <ETicketModal
          ticket={{
            bookingId: booking.id,
            eventCode: event.eventCode,
            eventName: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: event.dateTime,
            tickets: booking.tickets,
            totalPrice: booking.totalPrice,
            status: booking.status,
          }}
          onClose={() => setShowETicket(false)}
        />
      )}
    </article>
  );
}
