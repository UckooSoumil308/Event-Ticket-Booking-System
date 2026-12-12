import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Ticket,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
import { downloadEventCalendar } from '../utils/calendarExport';
import {
  formatDate,
  formatPrice,
  formatTime,
  getCategoryVisual,
} from '../utils/eventVisuals';
import { renderAndDownloadTicketPng } from '../utils/ticketExport';

export interface ETicketModalData {
  bookingId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  dateTime: string;
  tickets: number;
  totalPrice: number;
  status: string;
}

interface ETicketModalProps {
  ticket: ETicketModalData;
  onClose: () => void;
}

export function ETicketModal({ ticket, onClose }: ETicketModalProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const visual = getCategoryVisual(ticket.category);

  const qrPayload = JSON.stringify({
    bookingId: ticket.bookingId,
    eventCode: ticket.eventCode,
    tickets: ticket.tickets,
    status: ticket.status,
  });

  const handleDownloadPng = () => {
    const qrCanvas =
      qrContainerRef.current?.querySelector('canvas') ?? null;
    renderAndDownloadTicketPng(ticket, qrCanvas);
  };

  const handleAddToCalendar = () => {
    downloadEventCalendar({
      bookingId: ticket.bookingId,
      eventCode: ticket.eventCode,
      name: ticket.eventName,
      venue: ticket.venue,
      dateTime: ticket.dateTime,
      tickets: ticket.tickets,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-ticket-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eticket-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg my-auto animate-ticket-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ticket-card overflow-hidden border-[#FF4D3D]/40 shadow-glow">
          {/* Top Gradient Header */}
          <div
            className="relative overflow-hidden px-6 pt-6 pb-5"
            style={{ background: visual.gradient }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-ticket-shimmer opacity-0"
            />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-black/30 border border-white/20 flex items-center justify-center">
                  <Ticket className="w-4 h-4 text-white" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
                    Official QR E-Ticket
                  </p>
                  <p className="font-mono text-xs font-semibold text-white">
                    {ticket.eventCode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-200 border border-emerald-400/50">
                  <CheckCircle2 className="w-3 h-3" />
                  {ticket.status}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close E-Ticket"
                  className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h2
              id="eticket-modal-title"
              className="relative z-10 mt-4 font-display text-2xl font-extrabold text-white"
            >
              {ticket.eventName}
            </h2>
          </div>

          {/* Ticket Info + Scannable QR Code */}
          <div className="p-6 flex flex-col sm:flex-row items-center sm:items-stretch justify-between gap-6">
            <div className="flex-1 space-y-3 text-xs text-zinc-300 w-full">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                <span className="font-medium text-white">{ticket.venue}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                <span>{formatDate(ticket.dateTime)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FF4D3D] shrink-0" />
                <span>{formatTime(ticket.dateTime)}</span>
              </div>

              <div className="pt-3 border-t border-[#23232D] grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                    Tickets
                  </p>
                  <p className="font-display text-base font-bold text-white">
                    {ticket.tickets} {ticket.tickets === 1 ? 'Seat' : 'Seats'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                    Total Paid
                  </p>
                  <p className="font-display text-base font-extrabold text-[#FF4D3D]">
                    {formatPrice(ticket.totalPrice)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center shrink-0">
              <div
                ref={qrContainerRef}
                className="p-3 rounded-2xl bg-white shadow-lg"
              >
                <QRCodeCanvas
                  value={qrPayload}
                  size={136}
                  bgColor="#FFFFFF"
                  fgColor="#0A0A0D"
                  level="M"
                />
              </div>
              <p className="mt-2 font-mono text-[10px] text-zinc-500 max-w-[150px] truncate">
                ID: {ticket.bookingId}
              </p>
            </div>
          </div>

          <div className="ticket-perforation" />

          {/* Export Actions */}
          <div className="px-6 py-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full gradient-accent px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 transition-all"
            >
              <Download className="w-4 h-4" />
              Download E-Ticket (PNG)
            </button>

            <button
              type="button"
              onClick={handleAddToCalendar}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0D] border border-[#23232D] hover:border-[#FF4D3D]/50 px-5 py-3 text-xs font-semibold text-zinc-200 hover:text-white transition-colors"
            >
              <CalendarPlus className="w-4 h-4 text-[#FF4D3D]" />
              Add to Calendar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
