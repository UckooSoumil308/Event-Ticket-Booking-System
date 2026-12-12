import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Event } from '../api/types';
import {
  formatDate,
  formatDateTime,
  formatPrice,
  formatTime,
  getCategoryVisual,
} from '../utils/eventVisuals';

export interface TicketPassDetails {
  bookingId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: string;
  selectedSeats?: string[];
  event: Pick<
    Event,
    'name' | 'eventCode' | 'venue' | 'category' | 'dateTime'
  > | null;
}

interface TicketPassModalProps {
  pass: TicketPassDetails;
  onClose: () => void;
  showNavigationActions?: boolean;
}

const BARCODE_BARS = [
  3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1, 4, 2, 3,
  1, 2, 1, 3,
];

export function TicketPassModal({
  pass,
  onClose,
  showNavigationActions = true,
}: TicketPassModalProps) {
  const visual = getCategoryVisual(pass.event?.category ?? 'concert');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-ticket-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-pass-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md my-auto animate-ticket-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Coral/Magenta Glow Behind Ticket */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-3xl opacity-45 blur-2xl"
          style={{
            background:
              'linear-gradient(135deg, rgba(138,35,135,0.6), rgba(233,64,87,0.55), rgba(255,77,61,0.6))',
          }}
        />

        {/* Ticket Stub Card */}
        <div className="relative ticket-card overflow-hidden border-[#FF4D3D]/40 shadow-glow">
          {/* Top Gradient Pass Header with Holographic Shimmer */}
          <div
            className="relative overflow-hidden px-6 pt-6 pb-5"
            style={{ background: visual.gradient }}
          >
            {/* Shimmer Sweep */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-ticket-shimmer opacity-0"
            />

            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-black/30 backdrop-blur-md border border-white/20 flex items-center justify-center">
                  <Ticket className="w-4 h-4 text-white" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
                    QUICKETS E-PASS
                  </p>
                  <p className="font-mono text-xs font-semibold text-white">
                    {pass.event?.eventCode ?? 'DIGITAL-PASS'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="animate-stamp-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 backdrop-blur-md">
                  <CheckCircle2 className="w-3 h-3" />
                  {pass.status}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close ticket pass"
                  className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 mt-5">
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-white/80 font-semibold">
                <Sparkles className="w-3 h-3" />
                {pass.event?.category ?? 'Live Event'}
              </span>
              <h2
                id="ticket-pass-title"
                className="mt-1 font-display text-2xl font-extrabold text-white leading-tight"
              >
                {pass.event?.name ?? 'Event Pass'}
              </h2>
            </div>
          </div>

          {/* Ticket Details Body */}
          <div className="px-6 py-5 space-y-4">
            {pass.event && (
              <div className="grid grid-cols-1 gap-2.5 text-xs text-zinc-300">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                  <span className="font-medium text-white">
                    {pass.event.venue}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                    {formatDate(pass.event.dateTime)}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                    {formatTime(pass.event.dateTime)}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Tickets
                </p>
                <p className="font-display text-lg font-bold text-white mt-0.5">
                  {pass.tickets} {pass.tickets === 1 ? 'Seat' : 'Seats'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Total Paid
                </p>
                <p className="font-display text-lg font-extrabold text-[#FF4D3D] mt-0.5">
                  {formatPrice(pass.totalPrice)}
                </p>
              </div>

              {pass.selectedSeats && pass.selectedSeats.length > 0 && (
                <div className="col-span-2 pt-2 border-t border-[#23232D] flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                    Assigned Seats
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#FF8A7A]">
                    {pass.selectedSeats.join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Perforated Divider with Semi-Circle Notches */}
          <div className="ticket-perforation" />

          {/* Stub Footer: Scannable Barcode & Pass ID */}
          <div className="px-6 py-5 space-y-4">
            <div className="flex flex-col items-center gap-2">
              <div
                aria-hidden="true"
                className="w-full h-11 rounded-xl bg-[#0A0A0D] border border-[#23232D] px-4 flex items-center justify-center gap-[3px]"
              >
                {BARCODE_BARS.map((width, idx) => (
                  <span
                    key={idx}
                    className="h-6 rounded-sm bg-zinc-200/90"
                    style={{ width: `${width * 2}px` }}
                  />
                ))}
              </div>
              <p className="font-mono text-[11px] text-zinc-400 tracking-wider">
                ID: {pass.bookingId}
              </p>
              <p className="text-[10px] text-zinc-500">
                Issued {formatDateTime(pass.bookedAt)}
              </p>
            </div>

            {showNavigationActions ? (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/bookings"
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full gradient-accent px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white shadow-glow hover:opacity-95 transition-all"
                >
                  My Bookings
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center rounded-full bg-[#0A0A0D] border border-[#23232D] px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
                >
                  Close Pass
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full inline-flex items-center justify-center rounded-full gradient-accent px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 transition-all"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
