import crypto from 'crypto';
import { env } from '../config/env';
import { AppError } from '../middlewares/error.middleware';
import {
  CreateEventInput,
  ImportLiveEventsInput,
} from '../validators/event.validator';

interface SerpApiDateInfo {
  start_date?: string;
  when?: string;
}

interface SerpApiVenueInfo {
  name?: string;
}

interface SerpApiTicketInfo {
  source?: string;
  link?: string;
  link_type?: string;
}

interface SerpApiEventItem {
  title?: string;
  date?: SerpApiDateInfo;
  address?: string[];
  venue?: SerpApiVenueInfo;
  description?: string;
  thumbnail?: string;
  image?: string;
  ticket_info?: SerpApiTicketInfo[];
}

interface SerpApiEventsResponse {
  error?: string;
  events_results?: SerpApiEventItem[];
}

const CATEGORY_DEFAULT_PRICE: Record<string, number> = {
  concert: 799,
  sports: 999,
  conference: 1499,
  theatre: 599,
};

const buildSearchQuery = (params: ImportLiveEventsInput): string => {
  const parts: string[] = [];
  if (params.keyword) parts.push(params.keyword);
  if (params.category) parts.push(params.category);
  parts.push('events');
  if (params.city) parts.push(`in ${params.city}`);
  return parts.join(' ');
};

const inferCategory = (
  requestedCategory: ImportLiveEventsInput['category'],
  text: string
): string => {
  if (requestedCategory) return requestedCategory;
  const lower = text.toLowerCase();
  if (/\b(conference|summit|expo|tech|meetup|seminar|workshop)\b/.test(lower)) {
    return 'conference';
  }
  if (/\b(match|cup|league|stadium|football|cricket|nba|championship)\b/.test(lower)) {
    return 'sports';
  }
  if (/\b(theatre|theater|play|musical|drama|opera|broadway|comedy)\b/.test(lower)) {
    return 'theatre';
  }
  return 'concert';
};

const parseSerpDateTime = (
  dateInfo: SerpApiDateInfo | undefined,
  now: Date
): Date | null => {
  const raw = (dateInfo?.when || dateInfo?.start_date || '').trim();
  if (!raw) return null;

  // Strip trailing time ranges like "Sat, Jan 15, 7:30 – 10:00 PM" -> keep start portion
  const cleaned = raw.split(/\s*[–—-]\s*/)[0].trim();
  const hasExplicitYear = /\b(19|20)\d{2}\b/.test(cleaned);

  if (hasExplicitYear) {
    const parsed = new Date(cleaned);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
    if (dateInfo?.start_date) {
      const fallback = new Date(dateInfo.start_date);
      if (!Number.isNaN(fallback.getTime())) {
        return fallback;
      }
    }
    return null;
  }

  // Yearless string (e.g., "Dec 28" or "Jan 15, 7:30 PM"): try current year, then next year if already passed.
  const currentYear = now.getFullYear();
  let parsed = new Date(`${cleaned} ${currentYear}`);
  if (Number.isNaN(parsed.getTime()) && dateInfo?.start_date) {
    parsed = new Date(`${dateInfo.start_date} ${currentYear}`);
  }
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  if (parsed <= now) {
    const nextYearParsed = new Date(`${cleaned} ${currentYear + 1}`);
    if (!Number.isNaN(nextYearParsed.getTime())) {
      return nextYearParsed;
    }
  }

  return parsed;
};

const extractTicketPrice = (
  item: SerpApiEventItem,
  category: string
): number => {
  const text = `${item.title ?? ''} ${item.description ?? ''}`;
  const priceMatch = text.match(/(?:\$|₹|USD|INR)\s*(\d+(?:\.\d{1,2})?)/i);
  if (priceMatch) {
    const parsed = Number(priceMatch[1]);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return CATEGORY_DEFAULT_PRICE[category] ?? 799;
};

const buildDeterministicEventCode = (
  title: string,
  startDate: string,
  venue: string
): string => {
  const digest = crypto
    .createHash('sha256')
    .update(`${title}|${startDate}|${venue}`.toLowerCase())
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();
  return `LIVE-${digest}`;
};

/**
 * Provider that fetches real-world events from SerpApi's Google Events engine
 * and maps them into validated internal event creation payloads.
 */
export class SerpApiEventsProvider {
  async fetchEvents(params: ImportLiveEventsInput): Promise<CreateEventInput[]> {
    const apiKey = (env.serpApiKey || process.env.SERPAPI_API_KEY || '').trim();
    if (!apiKey) {
      throw new AppError(
        'SERPAPI_API_KEY is not configured on the server',
        503
      );
    }

    const searchParams = new URLSearchParams({
      engine: 'google_events',
      q: buildSearchQuery(params),
      api_key: apiKey,
    });

    const url = `https://serpapi.com/search.json?${searchParams.toString()}`;

    let response: Response;
    try {
      response = await fetch(url);
    } catch {
      throw new AppError(
        'Unable to reach SerpApi Google Events service',
        502
      );
    }

    if (!response.ok) {
      throw new AppError(
        `SerpApi responded with upstream status ${response.status}`,
        502
      );
    }

    let payload: SerpApiEventsResponse;
    try {
      payload = (await response.json()) as SerpApiEventsResponse;
    } catch {
      throw new AppError('Invalid JSON response from SerpApi', 502);
    }

    if (payload.error) {
      throw new AppError(`SerpApi error: ${payload.error}`, 502);
    }

    const results = payload.events_results ?? [];
    const now = new Date();
    const mapped: CreateEventInput[] = [];

    for (const item of results) {
      if (mapped.length >= params.limit) break;

      const title = item.title?.trim();
      if (!title) continue;

      const parsedDate = parseSerpDateTime(item.date, now);
      if (!parsedDate || parsedDate <= now) {
        continue;
      }

      const venue =
        item.venue?.name?.trim() ||
        item.address?.filter(Boolean).join(', ').trim() ||
        params.city ||
        'TBA Venue';

      const category = inferCategory(
        params.category,
        `${title} ${item.description ?? ''}`
      );

      const startKey = item.date?.start_date || parsedDate.toISOString();
      const eventCode = buildDeterministicEventCode(title, startKey, venue);
      const imageUrl = (item.image || item.thumbnail || '').trim();

      mapped.push({
        eventCode,
        name: title,
        venue,
        category,
        dateTime: parsedDate,
        ticketPrice: extractTicketPrice(item, category),
        seatsAvailable: params.defaultSeats,
        ...(imageUrl ? { imageUrl } : {}),
      });
    }

    return mapped;
  }
}

export const serpApiEventsProvider = new SerpApiEventsProvider();
