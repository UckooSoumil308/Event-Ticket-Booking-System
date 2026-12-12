import { AlertCircle, AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { extractApiErrorMessage } from '../../api/client';
import { eventsApi } from '../../api/events.api';
import type { Event } from '../../api/types';

interface DeleteEventModalProps {
  event: Event;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export function DeleteEventModal({
  event,
  onClose,
  onDeleted,
}: DeleteEventModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      await eventsApi.deleteEvent(event.id);
      onDeleted(event.id);
      onClose();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to delete event.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-event-title"
    >
      <div className="ticket-card w-full max-w-md overflow-hidden">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <span className="eyebrow-label">Danger Zone</span>
              <h2
                id="delete-event-title"
                className="mt-1 font-display text-xl font-extrabold text-white"
              >
                Delete Event?
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-[#0A0A0D] border border-[#23232D] text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="ticket-perforation" />

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-3.5 py-3 text-xs text-[#FF8A7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-sm text-zinc-300 leading-relaxed">
            You are about to permanently remove{' '}
            <strong className="text-white">{event.name}</strong>{' '}
            <span className="font-mono text-xs text-zinc-400">
              ({event.eventCode})
            </span>
            . This action cannot be undone.
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-zinc-300 bg-[#0A0A0D] border border-[#23232D] hover:text-white disabled:opacity-50 transition-colors"
            >
              Keep Event
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 hover:bg-rose-500 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white disabled:opacity-60 transition-colors"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Delete Event
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
