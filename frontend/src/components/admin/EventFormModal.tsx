import { AlertCircle, Loader2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../../api/client';
import { eventsApi } from '../../api/events.api';
import type { Event } from '../../api/types';

interface EventFormModalProps {
  event: Event | null;
  onClose: () => void;
  onSaved: (saved: Event, isEdit: boolean) => void;
}

const PRESET_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Converts an ISO timestamp into a local `YYYY-MM-DDTHH:mm` string
 * for `<input type="datetime-local">` without UTC timezone drift.
 */
const toLocalDateTimeInput = (isoString: string): string => {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const getDefaultFutureDateTime = (): string => {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  future.setMinutes(0, 0, 0);
  return toLocalDateTimeInput(future.toISOString());
};

export function EventFormModal({ event, onClose, onSaved }: EventFormModalProps) {
  const isEdit = event !== null;

  const initialPreset =
    event &&
    PRESET_CATEGORIES.includes(
      event.category.toLowerCase() as (typeof PRESET_CATEGORIES)[number]
    )
      ? event.category.toLowerCase()
      : event
        ? 'custom'
        : 'concert';

  const [eventCode, setEventCode] = useState(event?.eventCode ?? '');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [categorySelect, setCategorySelect] = useState<string>(initialPreset);
  const [customCategory, setCustomCategory] = useState<string>(
    initialPreset === 'custom' && event ? event.category : ''
  );
  const [dateTime, setDateTime] = useState<string>(
    event ? toLocalDateTimeInput(event.dateTime) : getDefaultFutureDateTime()
  );
  const [ticketPrice, setTicketPrice] = useState<string>(
    event ? String(event.ticketPrice) : '50'
  );
  const [seatsAvailable, setSeatsAvailable] = useState<string>(
    event ? String(event.seatsAvailable) : '100'
  );

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedCode = eventCode.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedVenue = venue.trim();
    const resolvedCategory =
      categorySelect === 'custom' ? customCategory.trim() : categorySelect;

    if (!normalizedCode) {
      setError('Event code is required (e.g., CONC-2026-01).');
      return;
    }
    if (!trimmedName) {
      setError('Event name is required.');
      return;
    }
    if (!trimmedVenue) {
      setError('Venue is required.');
      return;
    }
    if (!resolvedCategory) {
      setError('Category is required.');
      return;
    }

    const parsedDate = new Date(dateTime);
    if (!dateTime || Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid date and time.');
      return;
    }

    const parsedPrice = Number(ticketPrice);
    if (ticketPrice.trim() === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Ticket price must be 0 or greater.');
      return;
    }

    const parsedSeats = Number(seatsAvailable);
    if (
      seatsAvailable.trim() === '' ||
      Number.isNaN(parsedSeats) ||
      !Number.isInteger(parsedSeats) ||
      parsedSeats < 0
    ) {
      setError('Seats available must be a whole number (0 or greater).');
      return;
    }

    const payload = {
      eventCode: normalizedCode,
      name: trimmedName,
      venue: trimmedVenue,
      category: resolvedCategory,
      dateTime: parsedDate.toISOString(),
      ticketPrice: parsedPrice,
      seatsAvailable: parsedSeats,
    };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await eventsApi.updateEvent(event.id, payload)
        : await eventsApi.createEvent(payload);
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setError(
        extractApiErrorMessage(
          err,
          isEdit ? 'Unable to update event.' : 'Unable to create event.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="ticket-card w-full max-w-xl overflow-hidden my-auto">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div>
            <span className="eyebrow-label">
              {isEdit ? 'Edit Event' : 'New Show'}
            </span>
            <h2
              id="event-form-title"
              className="mt-1.5 font-display text-2xl font-extrabold text-white"
            >
              {isEdit ? 'Update Event Details' : 'Create Live Event'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-[#0A0A0D] border border-[#23232D] text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="ticket-perforation" />

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-3.5 py-3 text-xs text-[#FF8A7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="event-code"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value.toUpperCase())}
                placeholder="CONC-2026-01"
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Category
              </label>
              <select
                id="event-category"
                value={categorySelect}
                onChange={(e) => setCategorySelect(e.target.value)}
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF4D3D]"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="custom">Other / Custom</option>
              </select>
            </div>
          </div>

          {categorySelect === 'custom' && (
            <div>
              <label
                htmlFor="event-custom-category"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Custom Category
              </label>
              <input
                id="event-custom-category"
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g. Comedy, Festival"
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="event-name"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Echoes of Tomorrow World Tour"
              className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="event-venue"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Grand Arena"
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>

            <div>
              <label
                htmlFor="event-datetime"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Date &amp; Time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="event-price"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Ticket Price (USD)
              </label>
              <input
                id="event-price"
                type="number"
                min={0}
                step="any"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="150"
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Seats Available
              </label>
              <input
                id="event-seats"
                type="number"
                min={0}
                step={1}
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                placeholder="250"
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#23232D]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-zinc-300 bg-[#0A0A0D] border border-[#23232D] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isEdit ? 'Saving...' : 'Creating...'}
                </>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Create Event'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
