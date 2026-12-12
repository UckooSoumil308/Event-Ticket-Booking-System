import { AlertCircle, ArrowRight, Loader2, Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../../api/client';
import { eventsApi } from '../../api/events.api';
import type { Event } from '../../api/types';

interface AddSeatsModalProps {
  event: Event;
  onClose: () => void;
  onUpdated: (updated: Event) => void;
}

const PRESET_INCREMENTS = [10, 25, 50, 100] as const;

export function AddSeatsModal({
  event,
  onClose,
  onUpdated,
}: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState<string>('25');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedSeats = Number(seatsInput);
  const isValidCount =
    seatsInput.trim() !== '' &&
    Number.isInteger(parsedSeats) &&
    parsedSeats >= 1;

  const previewTotal = isValidCount
    ? event.seatsAvailable + parsedSeats
    : event.seatsAvailable;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidCount) {
      setError('Please enter a whole number of seats (at least 1).');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await eventsApi.addSeats(event.id, parsedSeats);
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to add seats.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-title"
    >
      <div className="ticket-card w-full max-w-md overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div>
            <span className="eyebrow-label">Inventory Boost</span>
            <h2
              id="add-seats-title"
              className="mt-1.5 font-display text-xl font-extrabold text-white"
            >
              Add Seats
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {event.name}{' '}
              <span className="font-mono text-zinc-300">({event.eventCode})</span>
            </p>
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

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-3.5 py-3 text-xs text-[#FF8A7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick-Add Presets */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Quick Presets
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_INCREMENTS.map((preset) => {
                const selected = parsedSeats === preset && isValidCount;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSeatsInput(String(preset));
                      setError(null);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      selected
                        ? 'gradient-accent text-white shadow-glow'
                        : 'bg-[#0A0A0D] text-zinc-300 border border-[#23232D] hover:border-[#FF4D3D]'
                    }`}
                  >
                    +{preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Seat Input */}
          <div>
            <label
              htmlFor="add-seats-count"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
            >
              Seats to Add
            </label>
            <input
              id="add-seats-count"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-4 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-[#FF4D3D]"
            />
          </div>

          {/* Live Capacity Preview */}
          <div className="rounded-xl bg-[#0A0A0D] border border-[#23232D] p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                Current Seats
              </p>
              <p className="font-display text-xl font-bold text-zinc-300">
                {event.seatsAvailable}
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-[#FF4D3D]" />
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                New Total Seats
              </p>
              <p className="font-display text-xl font-extrabold text-emerald-400">
                {previewTotal}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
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
              className="inline-flex items-center gap-1.5 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Confirm Add
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
