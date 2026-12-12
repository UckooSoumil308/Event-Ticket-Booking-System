import { ArrowUpRight, Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Event } from '../api/types';
import {
  formatDate,
  formatPrice,
  formatTime,
  getCategoryVisual,
  isEventPast,
} from '../utils/eventVisuals';

interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const navigate = useNavigate();
  const visual = getCategoryVisual(event.category);
  const [imgSrc, setImgSrc] = useState<string>(
    event.imageUrl?.trim() || visual.imageUrl
  );
  const [imageHidden, setImageHidden] = useState(false);

  const CategoryIcon = visual.icon;
  const started = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const isLowSeats = !started && !soldOut && event.seatsAvailable <= 10;
  const isDisabled = started || soldOut;

  const buttonLabel = started
    ? 'Event Started'
    : soldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="ticket-card overflow-hidden flex flex-col group hover:border-[#FF4D3D]/45 transition-all duration-300">
      {/* Cover Visual */}
      <div
        className="relative h-44 overflow-hidden"
        style={{ background: visual.gradient }}
      >
        {!imageHidden && (
          <img
            src={imgSrc}
            alt={event.name}
            onError={() => {
              if (imgSrc !== visual.imageUrl) {
                setImgSrc(visual.imageUrl);
              } else {
                setImageHidden(true);
              }
            }}
            className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#141419] via-[#141419]/35 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#0A0A0D]/80 backdrop-blur-md border border-white/10 text-white">
            <CategoryIcon className="w-3.5 h-3.5 text-[#FF4D3D]" />
            {event.category}
          </span>

          <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-[#0A0A0D]/80 backdrop-blur-md border border-white/10 text-zinc-300">
            {event.eventCode}
          </span>
        </div>

        {/* Low-seat / Sold-out Pulse Badge */}
        {isLowSeats && (
          <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FF4D3D] text-white shadow-glow animate-pulse">
            Only {event.seatsAvailable} left
          </span>
        )}
        {soldOut && !started && (
          <span className="absolute bottom-3 left-3.5 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-zinc-900/90 border border-rose-500/40 text-rose-300">
            Sold Out
          </span>
        )}
      </div>

      {/* Main Details */}
      <div className="p-5 flex-1 flex flex-col">
        <h3 className="font-display text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-[#FF8A7A] transition-colors">
          {event.name}
        </h3>

        <div className="mt-3.5 space-y-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#FF4D3D] shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#FF4D3D] shrink-0" />
            <span>{formatDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#FF4D3D] shrink-0" />
            <span>{formatTime(event.dateTime)}</span>
          </div>
        </div>
      </div>

      {/* Ticket Stub Perforation */}
      <div className="ticket-perforation" />

      {/* Stub Footer: Price, Seats, CTA */}
      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-xl font-extrabold text-white">
            {formatPrice(event.ticketPrice)}
          </p>
          <p className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
            <Ticket className="w-3 h-3 text-[#FF4D3D]" />
            {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
          </p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() =>
            navigate(`/events/${event.id}/book`, { state: { event } })
          }
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.1em] transition-all ${
            isDisabled
              ? 'bg-[#1D1D25] text-zinc-500 border border-[#2A2A35] cursor-not-allowed'
              : 'gradient-accent text-white shadow-glow hover:opacity-95'
          }`}
        >
          {buttonLabel}
          {!isDisabled && <ArrowUpRight className="w-3.5 h-3.5" />}
        </button>
      </div>
    </article>
  );
}
