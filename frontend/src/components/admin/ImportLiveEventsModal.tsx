import { AlertCircle, CheckCircle2, Globe, Loader2, Radio, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { extractApiErrorMessage } from '../../api/client';
import { eventsApi } from '../../api/events.api';
import type {
  ImportLiveEventsParams,
  ImportLiveEventsResult,
} from '../../api/types';
import { useRegion } from '../../context/RegionContext';

interface ImportLiveEventsModalProps {
  onClose: () => void;
  onImported: (result: ImportLiveEventsResult) => void;
}

const CATEGORIES: ReadonlyArray<{
  value: NonNullable<ImportLiveEventsParams['category']>;
  label: string;
}> = [
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

const LIMIT_OPTIONS = [5, 10, 15] as const;

export function ImportLiveEventsModal({
  onClose,
  onImported,
}: ImportLiveEventsModalProps) {
  const { region } = useRegion();
  const suggestedCities = region.suggestedCities;

  const [category, setCategory] =
    useState<NonNullable<ImportLiveEventsParams['category']>>('concert');
  const [city, setCity] = useState<string>(suggestedCities[0] ?? 'Hyderabad');
  const [keyword, setKeyword] = useState<string>('');
  const [limit, setLimit] = useState<number>(10);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportLiveEventsResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSummary(null);
    setLoading(true);

    try {
      const result = await eventsApi.importLiveEvents({
        category,
        city: city.trim() || undefined,
        keyword: keyword.trim() || undefined,
        limit,
      });
      setSummary(result);
      onImported(result);
    } catch (err) {
      setError(
        extractApiErrorMessage(err, 'Failed to fetch live events from SerpApi.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-live-title"
    >
      <div className="ticket-card w-full max-w-lg overflow-hidden my-auto">
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shadow-glow shrink-0">
              <Radio className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="eyebrow-label">Live Feed Sync</span>
              <h2
                id="import-live-title"
                className="mt-1 font-display text-xl font-extrabold text-white"
              >
                Sync Live Events
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-[#0A0A0D] border border-[#23232D] text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="ticket-perforation" />

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-[#FF4D3D]/10 border border-[#FF4D3D]/40 px-3.5 py-3 text-xs text-[#FF8A7A]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D3D]" />
              <span>{error}</span>
            </div>
          )}

          {summary && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-3 text-xs text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>
                Imported {summary.importedCount} live events (
                {summary.skippedCount} duplicates skipped)
              </span>
            </div>
          )}

          {/* Category */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-2">
              Category
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((item) => {
                const selected = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setCategory(item.value)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                      selected
                        ? 'gradient-accent text-white shadow-glow'
                        : 'bg-[#0A0A0D] text-zinc-300 border border-[#23232D] hover:border-[#FF4D3D]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* City */}
          <div>
            <label
              htmlFor="import-city"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
            >
              City
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="import-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Hyderabad, Mumbai, London..."
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {suggestedCities.map((presetCity) => (
                <button
                  key={presetCity}
                  type="button"
                  onClick={() => setCity(presetCity)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    city.trim().toLowerCase() === presetCity.toLowerCase()
                      ? 'bg-[#FF4D3D]/15 text-[#FF8A7A] border-[#FF4D3D]/40'
                      : 'bg-[#0A0A0D] text-zinc-400 border-[#23232D] hover:text-white'
                  }`}
                >
                  {presetCity}
                </button>
              ))}
            </div>
          </div>

          {/* Keyword & Limit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="import-keyword"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5"
              >
                Keyword (Optional)
              </label>
              <input
                id="import-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. Rock, AI, IPL..."
                className="w-full rounded-xl bg-[#0A0A0D] border border-[#23232D] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#FF4D3D]"
              />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400 mb-1.5">
                Limit
              </p>
              <div className="grid grid-cols-3 gap-2">
                {LIMIT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setLimit(opt)}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                      limit === opt
                        ? 'gradient-accent text-white shadow-glow'
                        : 'bg-[#0A0A0D] text-zinc-300 border border-[#23232D] hover:border-[#FF4D3D]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 flex flex-wrap items-center justify-end gap-3 border-t border-[#23232D]">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-semibold text-zinc-300 bg-[#0A0A0D] border border-[#23232D] hover:text-white transition-colors"
            >
              {summary ? 'Done' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full gradient-accent px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-glow hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Syncing Events...
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4" />
                  Fetch &amp; Broadcast Live Events
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
