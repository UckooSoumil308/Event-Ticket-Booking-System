import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';
import { createTestEvent } from './helpers/event.helper';

const daysFromNow = (days: number): Date =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const extractEvents = (body: unknown): Array<Record<string, unknown>> => {
  if (Array.isArray(body)) {
    return body as Array<Record<string, unknown>>;
  }
  if (typeof body === 'object' && body !== null && 'events' in body) {
    return (body as { events: Array<Record<string, unknown>> }).events;
  }
  return [];
};

describe('Events Search API (Phase 3)', () => {
  let userToken: string;

  let day5: Date;
  let day10: Date;
  let day15: Date;
  let day20: Date;
  let day25: Date;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const user = await createTestUserAndToken();
    userToken = user.token;

    day5 = daysFromNow(5);
    day10 = daysFromNow(10);
    day15 = daysFromNow(15);
    day20 = daysFromNow(20);
    day25 = daysFromNow(25);

    // Past event (must be excluded from upcoming searches)
    await createTestEvent({
      eventCode: 'EVT-PAST',
      name: 'Vintage Rock Night',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: daysFromNow(-5),
      ticketPrice: 300,
    });

    // Seed upcoming events out of order to verify chronological sorting
    await createTestEvent({
      eventCode: 'EVT-INDIE',
      name: 'Indie Rock Evening',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: day25,
      ticketPrice: 1000,
    });

    await createTestEvent({
      eventCode: 'EVT-SPORTS',
      name: 'Champions Final',
      venue: 'National Stadium',
      category: 'sports',
      dateTime: day15,
      ticketPrice: 1200,
    });

    await createTestEvent({
      eventCode: 'EVT-ROCK',
      name: 'Summer Rock Festival',
      venue: 'Grand Arena',
      category: 'concert',
      dateTime: day5,
      ticketPrice: 800,
    });

    await createTestEvent({
      eventCode: 'EVT-TECH',
      name: 'Tech Summit C++',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: day10,
      ticketPrice: 1500,
    });

    await createTestEvent({
      eventCode: 'EVT-THEATRE',
      name: 'Hamlet Live',
      venue: 'Royal Theatre',
      category: 'theatre',
      dateTime: day20,
      ticketPrice: 400,
    });
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  describe('Auth & Empty State', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events/search');
      expect(res.status).toBe(401);
    });

    it('should return 200 and [] when no events match the search criteria', async () => {
      const res = await request(app)
        .get('/api/events/search?name=nonexistent-event-xyz')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(extractEvents(res.body)).toEqual([]);
    });

    it('should return all upcoming events sorted ascending when no query params are provided', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual([
        'EVT-ROCK',
        'EVT-TECH',
        'EVT-SPORTS',
        'EVT-THEATRE',
        'EVT-INDIE',
      ]);
    });
  });

  describe('Individual Filters', () => {
    it('should filter by name using case-insensitive partial match', async () => {
      const res = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK', 'EVT-INDIE']);
    });

    it('should safely handle regex special characters in name search (e.g. C++)', async () => {
      const res = await request(app)
        .get(`/api/events/search?name=${encodeURIComponent('C++')}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-TECH']);
    });

    it('should filter by venue using case-insensitive partial match', async () => {
      const res = await request(app)
        .get('/api/events/search?venue=arena')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK', 'EVT-INDIE']);
    });

    it('should filter by category using case-insensitive exact match', async () => {
      const res = await request(app)
        .get('/api/events/search?category=CONCERT')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK', 'EVT-INDIE']);

      const partialRes = await request(app)
        .get('/api/events/search?category=conc')
        .set('Authorization', `Bearer ${userToken}`);

      expect(partialRes.status).toBe(200);
      expect(extractEvents(partialRes.body)).toEqual([]);
    });

    it('should filter by startDate only (inclusive)', async () => {
      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(day15.toISOString())}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual([
        'EVT-SPORTS',
        'EVT-THEATRE',
        'EVT-INDIE',
      ]);
    });

    it('should filter by endDate only (inclusive)', async () => {
      const res = await request(app)
        .get(`/api/events/search?endDate=${encodeURIComponent(day10.toISOString())}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK', 'EVT-TECH']);
    });

    it('should filter by both startDate and endDate (inclusive)', async () => {
      const res = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(
            day10.toISOString()
          )}&endDate=${encodeURIComponent(day20.toISOString())}`
        )
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual([
        'EVT-TECH',
        'EVT-SPORTS',
        'EVT-THEATRE',
      ]);
    });

    it('should filter by minPrice only (inclusive)', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=1000')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual([
        'EVT-TECH',
        'EVT-SPORTS',
        'EVT-INDIE',
      ]);
    });

    it('should filter by maxPrice only (inclusive)', async () => {
      const res = await request(app)
        .get('/api/events/search?maxPrice=800')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK', 'EVT-THEATRE']);
    });

    it('should filter by both minPrice and maxPrice (inclusive)', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=800&maxPrice=1200')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual([
        'EVT-ROCK',
        'EVT-SPORTS',
        'EVT-INDIE',
      ]);
    });
  });

  describe('Combined Filters', () => {
    it('should return only events matching ALL combined query parameters', async () => {
      const start = encodeURIComponent(day5.toISOString());
      const end = encodeURIComponent(day20.toISOString());
      const res = await request(app)
        .get(
          `/api/events/search?category=concert&venue=arena&minPrice=500&maxPrice=1500&startDate=${start}&endDate=${end}`
        )
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEvents(res.body);
      expect(events.map((e) => e.eventCode)).toEqual(['EVT-ROCK']);
    });
  });

  describe('Validation Errors (400)', () => {
    it('should reject invalid startDate or endDate strings with 400', async () => {
      const badStart = await request(app)
        .get('/api/events/search?startDate=not-a-date')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badStart.status).toBe(400);

      const badEnd = await request(app)
        .get('/api/events/search?endDate=invalid-date')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badEnd.status).toBe(400);
    });

    it('should reject startDate after endDate with 400', async () => {
      const start = encodeURIComponent(day20.toISOString());
      const end = encodeURIComponent(day5.toISOString());
      const res = await request(app)
        .get(`/api/events/search?startDate=${start}&endDate=${end}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('should reject negative or non-numeric minPrice / maxPrice with 400', async () => {
      const negMin = await request(app)
        .get('/api/events/search?minPrice=-10')
        .set('Authorization', `Bearer ${userToken}`);
      expect(negMin.status).toBe(400);

      const negMax = await request(app)
        .get('/api/events/search?maxPrice=-5')
        .set('Authorization', `Bearer ${userToken}`);
      expect(negMax.status).toBe(400);

      const alphaMin = await request(app)
        .get('/api/events/search?minPrice=abc')
        .set('Authorization', `Bearer ${userToken}`);
      expect(alphaMin.status).toBe(400);

      const alphaMax = await request(app)
        .get('/api/events/search?maxPrice=xyz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(alphaMax.status).toBe(400);
    });

    it('should reject minPrice > maxPrice with 400', async () => {
      const res = await request(app)
        .get('/api/events/search?minPrice=1500&maxPrice=500')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });
  });
});
