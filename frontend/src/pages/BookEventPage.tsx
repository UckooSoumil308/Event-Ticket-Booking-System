import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MapPin,
  Ticket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { bookingsApi } from '../api/bookings.api';
import { extractApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events.api';
import type { Booking, Event } from '../api/types';
import { ETicketModal } from '../components/ETicketModal';
import {
  getDefaultFirstSeatForCategory,
  StadiumSeatMap,
} from '../components/StadiumSeatMap';
import { TicketPassModal } from '../components/TicketPassModal';
import { downloadEventCalendar } from '../utils/calendarExport';
import {
  formatDate,
  formatDateBadgeParts,
  formatDateTime,
  formatPrice,
  formatTime,
  isEventPast,
} from '../utils/eventVisuals';

type BookingStep = 1 | 2 | 3;

const STEPS: ReadonlyArray<{ step: BookingStep; label: string }> = [
  { step: 1, label: 'Select Seats' },
  { step: 2, label: 'Order Overview' },
  { step: 3, label: 'Confirmed' },
];

const formatCountdown = (secondsRemaining: number): string => {
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export function BookEventPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEvent =
    (location.state as { event?: Event } | null)?.event ?? null;

  const [event, setEvent] = useState<Event | null>(initialEvent);
  const [loadingEvent, setLoadingEvent] = useState<boolean>(!initialEvent);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [step, setStep] = useState<BookingStep>(1);
  const [tickets, setTickets] = useState<number>(() =>
    initialEvent && initialEvent.seatsAvailable > 0 ? 1 : 0
  );
  const [selectedSeats, setSelectedSeats] = useState<string[]>(() =>
    initialEvent && initialEvent.seatsAvailable > 0
      ? [getDefaultFirstSeatForCategory(initialEvent.category)]
      : []
  );

  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [showTicketPopup, setShowTicketPopup] = useState<boolean>(false);
  const [showETicketModal, setShowETicketModal] = useState<boolean>(false);

  // Fetch event if page was refreshed directly without router state
  useEffect(() => {
    if (event || !id) return;

    let cancelled = false;
    const loadEvent = async () => {
      setLoadingEvent(true);
      setLoadError(null);
      try {
        const upcoming = await eventsApi.getUpcomingEvents();
        const found = upcoming.find((ev) => ev.id === id) ?? null;
        if (!cancelled) {
          if (!found) {
            setLoadError('Event could not be found or has already ended.');
          } else {
            setEvent(found);
            if (found.seatsAvailable > 0) {
              setTickets(1);
              setSelectedSeats([getDefaultFirstSeatForCategory(found.category)]);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(extractApiErrorMessage(err, 'Failed to load event details.'));
        }
      } finally {
        if (!cancelled) {
          setLoadingEvent(false);
        }
      }
    };

    void loadEvent();
    return () => {
      cancelled = true;
    };
  }, [event, id]);

  // Live 10-minute checkout countdown timer (stops once confirmed)
  useEffect(() => {
    if (step === 3) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const handleConfirmBooking = async () => {
    if (!event) return;
    setBookingError(null);
    setSubmitting(true);

    try {
      const booking = await bookingsApi.bookTickets(event.id, tickets);
      setConfirmedBooking(booking);
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              seatsAvailable: Math.max(0, prev.seatsAvailable - tickets),
            }
          : prev
      );
      setStep(3);
      setShowTicketPopup(true);
    } catch (err) {
      setBookingError(
        extractApiErrorMessage(err, 'Unable to complete your booking.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingEvent) {
    return (
      <div className="ticket-card p-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#FF4D3D]" />
        <p className="text-sm text-zinc-400">Loading arena layout...</p>
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="ticket-card p-10 max-w-xl mx-auto text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-[#FF4D3D] mx-auto" />
        <h1 className="font-display text-2xl font-bold">Event Unavailable</h1>
        <p className="text-sm text-zinc-400">
          {loadError ?? 'We could not locate this event.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const dateBadge = formatDateBadgeParts(event.dateTime);
  const past = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const totalPrice = tickets * event.ticketPrice;

  return (
    <div className="space-y-8">
      {/* Top Event Summary Header (Reference Image 2 adapted to dark mode) */}
      <section className="ticket-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 sm:gap-5">
          {/* Glowing Gradient Date Block */}
          <div className="w-20 shrink-0 rounded-2xl gradient-accent p-3 text-center shadow-glow">
            <p className="font-display text-2xl font-extrabold leading-none text-white">
              {dateBadge.day}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90 mt-1">
              {dateBadge.month.slice(0, 3)}
            </p>
            <p className="text-[10px] text-white/80">{dateBadge.year}</p>
            <span className="mt-1.5 inline-flex w-4 h-4 rounded-full bg-white/20 items-center justify-center">
              <Check className="w-2.5 h-2.5 text-white" />
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {event.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#0A0A0D] border border-[#23232D] text-zinc-300">
                {event.eventCode}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1">
                Status:{' '}
                <strong
                  className={
                    past
                      ? 'text-zinc-400'
                      : soldOut
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                  }
                >
                  {past ? 'Event Started' : soldOut ? 'Sold Out' : 'Available'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Ticket className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {formatPrice(event.ticketPrice)} / seat
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {formatTime(event.dateTime)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FF4D3D]" />
                {event.venue}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 border-t lg:border-t-0 border-[#23232D] pt-4 lg:pt-0">
          {step < 3 && (
            <div className="px-4 py-2 rounded-xl bg-[#0A0A0D] border border-[#23232D] text-xs">
              <span className="text-zinc-400 mr-2">Time left to complete order</span>
              <span className="font-mono font-bold text-[#FF4D3D]">
                {formatCountdown(secondsLeft)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-zinc-300 hover:text-white bg-[#0A0A0D] border border-[#23232D] hover:border-[#FF4D3D]/50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Events
          </button>
        </div>
      </section>

      {/* 3-Step Progress Stepper (Reference Image 2 adapted) */}
      <nav aria-label="Booking steps" className="max-w-2xl mx-auto">
        <ol className="grid grid-cols-3 items-center gap-2">
          {STEPS.map((item, idx) => {
            const isCompleted = step > item.step;
            const isCurrent = step === item.step;

            return (
              <li key={item.step} className="relative flex flex-col items-center">
                {idx > 0 && (
                  <div
                    className={`absolute top-4 -left-1/2 w-full h-0.5 -z-10 ${
                      step >= item.step ? 'gradient-accent' : 'bg-[#23232D]'
                    }`}
                  />
                )}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isCurrent || isCompleted
                      ? 'gradient-accent text-white shadow-glow'
                      : 'bg-[#141419] border border-[#23232D] text-zinc-500'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : item.step}
                </div>
                <span
                  className={`mt-2 text-xs font-semibold ${
                    isCurrent || isCompleted ? 'text-white' : 'text-zinc-500'
                  }`}
                >
                  {item.label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step 1: Interactive 3D Stadium Seat Map */}
      {step === 1 && (
        <StadiumSeatMap
          category={event.category}
          ticketPrice={event.ticketPrice}
          seatsAvailable={event.seatsAvailable}
          isPast={past}
          tickets={tickets}
          selectedSeats={selectedSeats}
          onTicketsAndSeatsChange={(nextTickets, nextSeats) => {
            setTickets(nextTickets);
            setSelectedSeats(nextSeats);
          }}
          onContinue={() => {
            setBookingError(null);
            setStep(2);
          }}
        />
      )}

      {/* Step 2: Order Overview */}
      {step === 2 && (
        <section className="ticket-card max-w-2xl mx-auto overflow-hidden">
          <div className="p-6 sm:p-8 space-y-5">
            <div>
              <span className="eyebrow-label">Order Overview</span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
                Review Your Ticket Pass
              </h2>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-4 py-3 text-xs text-[#FF8A7A]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
                <span>{bookingError}</span>
              </div>
            )}

            <div className="rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-zinc-400">Event</span>
                <span className="font-semibold text-white text-right">
                  {event.name} ({event.eventCode})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-400">Venue</span>
                <span className="text-zinc-200 text-right">{event.venue}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-400">Date &amp; Time</span>
                <span className="text-zinc-200 text-right">
                  {formatDate(event.dateTime)} &bull; {formatTime(event.dateTime)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-400">Selected Seats</span>
                <span className="font-mono text-xs text-[#FF8A7A] text-right">
                  {selectedSeats.length > 0
                    ? selectedSeats.join(', ')
                    : `${tickets} General Admission`}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-zinc-400">Tickets</span>
                <span className="font-semibold text-white">
                  {tickets} &times; {formatPrice(event.ticketPrice)}
                </span>
              </div>
            </div>
          </div>

          <div className="ticket-perforation" />

          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                Total Amount
              </p>
              <p className="font-display text-3xl font-extrabold text-white">
                {formatPrice(totalPrice)}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep(1)}
                className="px-5 py-3 rounded-full text-xs font-semibold text-zinc-300 bg-[#0A0A0D] border border-[#23232D] hover:text-white transition-colors"
              >
                Back to Seats
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-2 rounded-full gradient-accent px-7 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 disabled:opacity-60 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming...
                  </>
                ) : (
                  'Confirm Booking'
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Celebratory Confirmed Pass */}
      {step === 3 && confirmedBooking && (
        <section className="ticket-card max-w-2xl mx-auto overflow-hidden">
          <div className="p-6 sm:p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl gradient-accent mx-auto flex items-center justify-center shadow-glow">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
            <span className="eyebrow-label justify-center">Pass Issued</span>
            <h2 className="font-display text-3xl font-extrabold text-white">
              Booking <span className="text-[#FF4D3D]">Confirmed!</span>
            </h2>
            <p className="text-sm text-zinc-400">
              Your seats are locked in. Present your digital pass ID at the venue
              gate.
            </p>
          </div>

          <div className="ticket-perforation" />

          <div className="p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-5 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Booking ID
                </p>
                <p className="font-mono text-xs text-white mt-1 break-all">
                  {confirmedBooking.id}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Status
                </p>
                <span className="mt-1 inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {confirmedBooking.status}
                </span>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Event
                </p>
                <p className="font-semibold text-white mt-1">
                  {event.name} ({event.eventCode})
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Booked At
                </p>
                <p className="text-zinc-200 mt-1">
                  {formatDateTime(confirmedBooking.bookedAt)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Seats Booked
                </p>
                <p className="text-white font-semibold mt-1">
                  {confirmedBooking.tickets}{' '}
                  {confirmedBooking.tickets === 1 ? 'ticket' : 'tickets'}{' '}
                  {selectedSeats.length > 0 && (
                    <span className="text-xs font-mono text-[#FF8A7A]">
                      ({selectedSeats.join(', ')})
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                  Total Paid
                </p>
                <p className="font-display text-xl font-extrabold text-white mt-0.5">
                  {formatPrice(confirmedBooking.totalPrice)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowETicketModal(true)}
                className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 transition-all"
              >
                <Download className="w-4 h-4" />
                Download Ticket
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadEventCalendar({
                    bookingId: confirmedBooking.id,
                    eventCode: event.eventCode,
                    name: event.name,
                    venue: event.venue,
                    dateTime: event.dateTime,
                    tickets: confirmedBooking.tickets,
                  })
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0D] border border-[#23232D] px-5 py-3 text-xs font-semibold text-zinc-200 hover:border-[#FF4D3D]/50 hover:text-white transition-colors"
              >
                <CalendarPlus className="w-4 h-4 text-[#FF4D3D]" />
                Add to Calendar
              </button>
              <button
                type="button"
                onClick={() => setShowTicketPopup(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0D] border border-[#23232D] px-5 py-3 text-xs font-semibold text-zinc-200 hover:border-[#FF4D3D]/50 hover:text-white transition-colors"
              >
                <Ticket className="w-4 h-4 text-[#FF4D3D]" />
                View Animated Pass
              </button>
              <Link
                to="/bookings"
                className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0D] border border-[#23232D] px-5 py-3 text-xs font-semibold text-zinc-200 hover:border-[#FF4D3D]/50 hover:text-white transition-colors"
              >
                My Bookings
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0D] border border-[#23232D] px-5 py-3 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
              >
                <Calendar className="w-4 h-4 text-[#FF4D3D]" />
                Browse More Events
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Slick Pop-Up Ticket Pass Animation */}
      {showTicketPopup && confirmedBooking && (
        <TicketPassModal
          pass={{
            bookingId: confirmedBooking.id,
            tickets: confirmedBooking.tickets,
            totalPrice: confirmedBooking.totalPrice,
            bookedAt: confirmedBooking.bookedAt,
            status: confirmedBooking.status,
            selectedSeats,
            event,
          }}
          onClose={() => setShowTicketPopup(false)}
          showNavigationActions
        />
      )}

      {/* Downloadable QR E-Ticket Modal */}
      {showETicketModal && confirmedBooking && (
        <ETicketModal
          ticket={{
            bookingId: confirmedBooking.id,
            eventCode: event.eventCode,
            eventName: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: event.dateTime,
            tickets: confirmedBooking.tickets,
            totalPrice: confirmedBooking.totalPrice,
            status: confirmedBooking.status,
          }}
          onClose={() => setShowETicketModal(false)}
        />
      )}
    </div>
  );
}
