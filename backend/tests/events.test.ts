import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { createTestAdminAndToken, createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';

const futureDate = (daysFromNow: number): string =>
  new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

const pastDate = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

const extractEventsArray = (body: unknown): Array<Record<string, unknown>> => {
  if (Array.isArray(body)) {
    return body as Array<Record<string, unknown>>;
  }
  if (typeof body === 'object' && body !== null && 'events' in body) {
    return (body as { events: Array<Record<string, unknown>> }).events;
  }
  return [];
};

const extractEventObject = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'object' && body !== null && 'event' in body) {
    return (body as { event: Record<string, unknown> }).event;
  }
  return (body ?? {}) as Record<string, unknown>;
};

describe('Events CRUD API (Phase 2)', () => {
  let adminToken: string;
  let userToken: string;

  const baseEvent = {
    eventCode: 'EVT-101',
    name: 'Rock Concert Night',
    venue: 'City Arena',
    category: 'Concert',
    dateTime: futureDate(10),
    ticketPrice: 75,
    seatsAvailable: 100,
  };

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdminAndToken();
    const user = await createTestUserAndToken();
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  describe('POST /api/events', () => {
    it('should allow an admin to create an event and return 201 with its unique id', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(baseEvent);

      expect(res.status).toBe(201);
      const event = extractEventObject(res.body);
      expect(event.id).toBeTypeOf('string');
      expect(event.eventCode).toBe(baseEvent.eventCode);
      expect(event.name).toBe(baseEvent.name);
      expect(event.venue).toBe(baseEvent.venue);
      expect(event.category).toBe(baseEvent.category);
      expect(event.ticketPrice).toBe(baseEvent.ticketPrice);
      expect(event.seatsAvailable).toBe(baseEvent.seatsAvailable);
    });

    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(baseEvent);
      expect(res.status).toBe(401);
    });

    it('should reject regular users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baseEvent);

      expect(res.status).toBe(403);
    });

    it('should reject duplicate eventCode (case-insensitive & trimmed) with 409', async () => {
      const firstRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(baseEvent);
      expect(firstRes.status).toBe(201);

      const secondRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...baseEvent,
          eventCode: '  evt-101  ',
          name: 'Another Event',
        });

      expect(secondRes.status).toBe(409);
      expect(secondRes.body.message).toBeTypeOf('string');
      expect(secondRes.body.message.length).toBeGreaterThan(0);
    });

    it('should reject missing required fields with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete Event' });

      expect(res.status).toBe(400);
    });

    it('should reject negative ticketPrice with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, ticketPrice: -10 });

      expect(res.status).toBe(400);
    });

    it('should reject negative or non-integer seatsAvailable with 400', async () => {
      const negativeRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, seatsAvailable: -5 });
      expect(negativeRes.status).toBe(400);

      const decimalRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, seatsAvailable: 12.5 });
      expect(decimalRes.status).toBe(400);
    });

    it('should reject invalid dateTime with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, dateTime: 'not-a-date' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('should return 200 with an empty array when no upcoming events exist', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(extractEventsArray(res.body)).toEqual([]);
    });

    it('should return upcoming events sorted ascending by dateTime and exclude past events', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, eventCode: 'EVT-PAST', dateTime: pastDate(2) });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, eventCode: 'EVT-LATER', dateTime: futureDate(20) });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseEvent, eventCode: 'EVT-SOONER', dateTime: futureDate(5) });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const events = extractEventsArray(res.body);
      expect(events).toHaveLength(2);
      expect(events[0].eventCode).toBe('EVT-SOONER');
      expect(events[1].eventCode).toBe('EVT-LATER');
    });
  });

  describe('PUT /api/events/:id', () => {
    let createdEventId: string;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(baseEvent);
      createdEventId = String(extractEventObject(res.body).id);
    });

    it('should allow an admin to update event details and return 200', async () => {
      const updatedDate = futureDate(15);
      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-101-UPDATED',
          name: 'Rock Concert Deluxe',
          venue: 'Grand Arena',
          category: 'Music',
          dateTime: updatedDate,
          ticketPrice: 95,
          seatsAvailable: 120,
        });

      expect(res.status).toBe(200);
      const event = extractEventObject(res.body);
      expect(event.id).toBe(createdEventId);
      expect(event.eventCode).toBe('EVT-101-UPDATED');
      expect(event.name).toBe('Rock Concert Deluxe');
      expect(event.venue).toBe('Grand Arena');
      expect(event.category).toBe('Music');
      expect(event.ticketPrice).toBe(95);
      expect(event.seatsAvailable).toBe(120);
    });

    it('should allow an admin to update an event while keeping its own existing eventCode', async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: baseEvent.eventCode,
          name: 'Renamed Rock Concert',
        });

      expect(res.status).toBe(200);
      const event = extractEventObject(res.body);
      expect(event.eventCode).toBe(baseEvent.eventCode);
      expect(event.name).toBe('Renamed Rock Concert');
    });

    it('should reject updating eventCode to one used by another event with 409', async () => {
      const otherRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...baseEvent,
          eventCode: 'EVT-202',
          name: 'Jazz Night',
        });
      expect(otherRes.status).toBe(201);

      const updateRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-202' });

      expect(updateRes.status).toBe(409);
      expect(updateRes.body.message).toBeTypeOf('string');
      expect(updateRes.body.message.length).toBeGreaterThan(0);
    });

    it('should reject regular users with 403 and unauthenticated requests with 401', async () => {
      const unauthRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .send({ name: 'Hacked' });
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(userRes.status).toBe(403);
    });

    it('should return 404 for a non-existent event ID and 400 for a malformed ObjectId', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const notFoundRes = await request(app)
        .put(`/api/events/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Ghost Event' });
      expect(notFoundRes.status).toBe(404);

      const malformedRes = await request(app)
        .put('/api/events/not-a-valid-object-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Bad ID' });
      expect(malformedRes.status).toBe(400);
    });

    it('should reject invalid update fields with 400', async () => {
      const negPriceRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: -25 });
      expect(negPriceRes.status).toBe(400);

      const negSeatsRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seatsAvailable: -1 });
      expect(negSeatsRes.status).toBe(400);

      const decimalSeatsRes = await request(app)
        .put(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seatsAvailable: 3.5 });
      expect(decimalSeatsRes.status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    let createdEventId: string;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(baseEvent);
      createdEventId = String(extractEventObject(res.body).id);
    });

    it('should allow an admin to delete an event and remove it from GET /api/events', async () => {
      const deleteRes = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(deleteRes.status);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(extractEventsArray(listRes.body)).toEqual([]);
    });

    it('should reject regular users with 403 and unauthenticated requests with 401', async () => {
      const unauthRes = await request(app).delete(`/api/events/${createdEventId}`);
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .delete(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(403);
    });

    it('should return 404 for a non-existent event ID and 400 for a malformed ObjectId', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const notFoundRes = await request(app)
        .delete(`/api/events/${nonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFoundRes.status).toBe(404);

      const malformedRes = await request(app)
        .delete('/api/events/not-a-valid-object-id')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(malformedRes.status).toBe(400);
    });
  });
});
