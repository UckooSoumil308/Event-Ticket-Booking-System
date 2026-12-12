import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { Event } from '../src/models/event.model';
import { createTestAdminAndToken, createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';
import { createTestEvent } from './helpers/event.helper';

const extractEvent = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'object' && body !== null && 'event' in body) {
    return (body as { event: Record<string, unknown> }).event;
  }
  return (body ?? {}) as Record<string, unknown>;
};

describe('Add Seats API (Phase 4)', () => {
  let adminToken: string;
  let userToken: string;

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

  describe('Happy Paths', () => {
    it('should allow an admin to add seats and return 200 with updated seatsAvailable', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(extractEvent(res.body).seatsAvailable).toBe(60);

      const persisted = await Event.findById(event.id);
      expect(persisted?.seatsAvailable).toBe(60);
    });

    it('should restore availability when adding seats to a sold-out event', async () => {
      const event = await createTestEvent({ seatsAvailable: 0 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(extractEvent(res.body).seatsAvailable).toBe(25);
    });

    it('should atomically increment seats on concurrent add-seats requests', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 20 }),
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 30 }),
      ]);

      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);

      const persisted = await Event.findById(event.id);
      expect(persisted?.seatsAvailable).toBe(60);
    });
  });

  describe('Authorization', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 10 });

      expect(res.status).toBe(401);
    });

    it('should reject regular users with 403 and leave seatsAvailable unchanged', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });

      expect(res.status).toBe(403);

      const persisted = await Event.findById(event.id);
      expect(persisted?.seatsAvailable).toBe(10);
    });
  });

  describe('Validation & Error Handling', () => {
    it.each([
      ['zero seats', { seats: 0 }],
      ['negative seats', { seats: -10 }],
      ['non-integer seats', { seats: 5.5 }],
      ['numeric string', { seats: '50' }],
      ['missing seats field', {}],
    ])('should reject %s with 400 and leave seatsAvailable unchanged', async (_label, payload) => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.message).toBeTypeOf('string');
      expect(res.body.message.length).toBeGreaterThan(0);

      const persisted = await Event.findById(event.id);
      expect(persisted?.seatsAvailable).toBe(10);
    });

    it('should return 404 for a valid non-existent event ObjectId', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .post(`/api/events/${nonExistentId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });

      expect(res.status).toBe(404);
    });

    it('should return 400 for a malformed event ObjectId', async () => {
      const res = await request(app)
        .post('/api/events/not-a-valid-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });

      expect(res.status).toBe(400);
    });
  });
});
