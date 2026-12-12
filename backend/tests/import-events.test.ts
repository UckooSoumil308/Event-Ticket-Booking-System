import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { Event } from '../src/models/event.model';
import { createTestAdminAndToken, createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';

const futureIso = (daysFromNow: number): string =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const formatSerpStartDate = (iso: string): string => {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
};

const buildMockSerpResponse = () => {
  const future1 = futureIso(14);
  const future2 = futureIso(28);

  return {
    events_results: [
      {
        title: 'Hyderabad Symphony Live',
        date: {
          start_date: formatSerpStartDate(future1),
          when: `${formatSerpStartDate(future1)}, 7:30 PM`,
        },
        venue: { name: 'Shilpakala Vedika' },
        address: ['Hi-Tech City, Hyderabad', 'Telangana'],
        thumbnail: 'https://example.com/symphony.jpg',
      },
      {
        title: 'Deccan Indie Music Fest',
        date: {
          start_date: formatSerpStartDate(future2),
          when: `${formatSerpStartDate(future2)}, 6:00 PM`,
        },
        venue: { name: 'Hitex Exhibition Center' },
        address: ['Madhapur, Hyderabad'],
        thumbnail: 'https://example.com/indie.jpg',
      },
      {
        title: 'Throwback Vintage Show',
        date: {
          start_date: 'Jan 10, 2020',
          when: 'Jan 10, 2020, 8:00 PM',
        },
        venue: { name: 'Old Amphitheatre' },
        address: ['Banjara Hills, Hyderabad'],
        thumbnail: 'https://example.com/past.jpg',
      },
    ],
  };
};

describe('Live Events Import API (Phase 8.5)', () => {
  let adminToken: string;
  let userToken: string;
  let originalEnvApiKey: string | undefined;
  let originalConfigApiKey: unknown;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdminAndToken();
    const user = await createTestUserAndToken();
    adminToken = admin.token;
    userToken = user.token;

    originalEnvApiKey = process.env.SERPAPI_API_KEY;
    originalConfigApiKey = (env as Record<string, unknown>).serpApiKey;

    process.env.SERPAPI_API_KEY = 'test-serpapi-key';
    (env as Record<string, unknown>).serpApiKey = 'test-serpapi-key';
  });

  afterEach(async () => {
    vi.restoreAllMocks();

    if (originalEnvApiKey === undefined) {
      delete process.env.SERPAPI_API_KEY;
    } else {
      process.env.SERPAPI_API_KEY = originalEnvApiKey;
    }
    (env as Record<string, unknown>).serpApiKey = originalConfigApiKey;

    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  describe('Authorization', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/events/import-live')
        .send({ city: 'Hyderabad' });

      expect(res.status).toBe(401);
    });

    it('should reject regular authenticated users with 403', async () => {
      const res = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ city: 'Hyderabad' });

      expect(res.status).toBe(403);
    });
  });

  describe('Happy Path & Mapping', () => {
    it('should import upcoming SerpApi events, skip past events, and persist deterministic LIVE- eventCodes', async () => {
      const mockPayload = buildMockSerpResponse();
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockPayload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const res = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad', category: 'concert', limit: 5 });

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(201);
      expect(res.body.importedCount).toBe(2);
      expect(res.body.skippedCount).toBe(0);
      expect(Array.isArray(res.body.events)).toBe(true);
      expect(res.body.events).toHaveLength(2);

      const savedEvents = await Event.find({}).lean();
      expect(savedEvents).toHaveLength(2);

      for (const ev of res.body.events as Array<Record<string, unknown>>) {
        expect(String(ev.eventCode)).toMatch(/^LIVE-/);
        expect(ev.category).toBe('concert');
        expect(typeof ev.ticketPrice).toBe('number');
        expect(Number(ev.ticketPrice)).toBeGreaterThanOrEqual(0);
        expect(Number(ev.seatsAvailable)).toBeGreaterThan(0);
        expect(typeof ev.imageUrl).toBe('string');
      }
    });
  });

  describe('Idempotency / Unique eventCode', () => {
    it('should skip already imported events on subsequent calls without creating duplicates', async () => {
      const mockPayload = buildMockSerpResponse();
      vi.spyOn(global, 'fetch').mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify(mockPayload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      );

      const firstRes = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad', category: 'concert', limit: 5 });
      expect(firstRes.status).toBe(201);
      expect(firstRes.body.importedCount).toBe(2);

      const secondRes = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad', category: 'concert', limit: 5 });

      expect([200, 201]).toContain(secondRes.status);
      expect(secondRes.body.importedCount).toBe(0);
      expect(secondRes.body.skippedCount).toBe(2);

      const count = await Event.countDocuments({});
      expect(count).toBe(2);
    });
  });

  describe('Error Handling', () => {
    it('should return 503 with a clear message when SERPAPI_API_KEY is missing', async () => {
      delete process.env.SERPAPI_API_KEY;
      (env as Record<string, unknown>).serpApiKey = '';

      const res = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad' });

      expect(res.status).toBe(503);
      expect(res.body.message).toBeTypeOf('string');
      expect(res.body.message.length).toBeGreaterThan(0);
    });

    it.each([401, 429, 500])(
      'should return 502 when SerpApi responds with HTTP %i',
      async (upstreamStatus) => {
        vi.spyOn(global, 'fetch').mockResolvedValueOnce(
          new Response(JSON.stringify({ error: 'Upstream error' }), {
            status: upstreamStatus,
            headers: { 'Content-Type': 'application/json' },
          })
        );

        const res = await request(app)
          .post('/api/events/import-live')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ city: 'Hyderabad' });

        expect(res.status).toBe(502);
        expect(res.body.message).toBeTypeOf('string');
        expect(res.body.message.length).toBeGreaterThan(0);
      }
    );

    it('should reject invalid body params (limit: 50 or limit: 0) with 400', async () => {
      const tooHighRes = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad', limit: 50 });
      expect(tooHighRes.status).toBe(400);

      const zeroLimitRes = await request(app)
        .post('/api/events/import-live')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ city: 'Hyderabad', limit: 0 });
      expect(zeroLimitRes.status).toBe(400);
    });
  });
});
