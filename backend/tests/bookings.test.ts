import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { Event } from '../src/models/event.model';
import { createTestAdminAndToken, createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';
import { createTestEvent } from './helpers/event.helper';

const extractBooking = (body: unknown): Record<string, unknown> => {
  if (typeof body === 'object' && body !== null && 'booking' in body) {
    return (body as { booking: Record<string, unknown> }).booking;
  }
  return (body ?? {}) as Record<string, unknown>;
};

const extractBookings = (body: unknown): Array<Record<string, unknown>> => {
  if (Array.isArray(body)) {
    return body as Array<Record<string, unknown>>;
  }
  if (typeof body === 'object' && body !== null && 'bookings' in body) {
    return (body as { bookings: Array<Record<string, unknown>> }).bookings;
  }
  return [];
};

const pastDate = (daysAgo: number): Date =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

describe('Bookings & Cancellation API (Phase 5)', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;
  let secondUserToken: string;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await createTestAdminAndToken({ email: 'admin@bookings.test' });
    const user1 = await createTestUserAndToken({ email: 'user1@bookings.test' });
    const user2 = await createTestUserAndToken({ email: 'user2@bookings.test' });

    adminToken = admin.token;
    userToken = user1.token;
    userId = user1.user.id;
    secondUserToken = user2.token;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  describe('POST /api/events/:id/book', () => {
    it('should book tickets, return 201 with booking record, and decrement seatsAvailable', async () => {
      const event = await createTestEvent({
        seatsAvailable: 10,
        ticketPrice: 500,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      const booking = extractBooking(res.body);
      expect(booking.id).toBeTypeOf('string');
      expect(booking.user).toBeDefined();
      expect(booking.event).toBeDefined();
      expect(booking.tickets).toBe(2);
      expect(booking.totalPrice).toBe(1000);
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt).toBeTypeOf('string');
      expect(Number.isNaN(Date.parse(String(booking.bookedAt)))).toBe(false);

      const persistedEvent = await Event.findById(event.id);
      expect(persistedEvent?.seatsAvailable).toBe(8);
    });

    it('should snapshot totalPrice so later event ticketPrice updates do not alter existing bookings', async () => {
      const event = await createTestEvent({
        seatsAvailable: 10,
        ticketPrice: 500,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);
      expect(extractBooking(bookRes.body).totalPrice).toBe(1000);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 900 });
      expect(updateRes.status).toBe(200);

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookingsRes.status).toBe(200);

      const bookings = extractBookings(myBookingsRes.body);
      expect(bookings).toHaveLength(1);
      expect(bookings[0].totalPrice).toBe(1000);
    });

    it('should reject unauthenticated requests with 401', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it.each([
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -2 }],
      ['decimal tickets', { tickets: 1.5 }],
      ['string tickets', { tickets: '2' }],
      ['missing tickets', {}],
    ])('should reject %s with 400 and leave seatsAvailable unchanged', async (_label, payload) => {
      const event = await createTestEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.message).toBeTypeOf('string');
      expect(res.body.message.length).toBeGreaterThan(0);

      const persistedEvent = await Event.findById(event.id);
      expect(persistedEvent?.seatsAvailable).toBe(10);
    });

    it('should reject booking more tickets than available and sold-out events', async () => {
      const limitedEvent = await createTestEvent({ seatsAvailable: 3 });

      const overRes = await request(app)
        .post(`/api/events/${limitedEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      expect([400, 409]).toContain(overRes.status);
      expect(overRes.body.message).toBeTypeOf('string');
      expect((await Event.findById(limitedEvent.id))?.seatsAvailable).toBe(3);

      const soldOutEvent = await createTestEvent({ seatsAvailable: 0 });
      const soldOutRes = await request(app)
        .post(`/api/events/${soldOutEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect([400, 409]).toContain(soldOutRes.status);
      expect(soldOutRes.body.message).toBeTypeOf('string');
      expect((await Event.findById(soldOutEvent.id))?.seatsAvailable).toBe(0);
    });

    it('should reject booking a past event with 400 and leave seatsAvailable unchanged', async () => {
      const pastEvent = await createTestEvent({
        dateTime: pastDate(2),
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.message).toBeTypeOf('string');
      expect((await Event.findById(pastEvent.id))?.seatsAvailable).toBe(10);
    });

    it('should return 404 for a non-existent event ID and 400 for a malformed ObjectId', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const notFoundRes = await request(app)
        .post(`/api/events/${nonExistentId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(notFoundRes.status).toBe(404);

      const badIdRes = await request(app)
        .post('/api/events/not-a-valid-id/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(badIdRes.status).toBe(400);
    });

    it('should prevent overbooking under concurrent requests (atomic seat decrement)', async () => {
      const event = await createTestEvent({
        seatsAvailable: 5,
        ticketPrice: 100,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${secondUserToken}`)
          .send({ tickets: 4 }),
      ]);

      const statuses = [res1.status, res2.status];
      expect(statuses.filter((s) => s === 201)).toHaveLength(1);
      expect(statuses.filter((s) => s === 400 || s === 409)).toHaveLength(1);

      const persistedEvent = await Event.findById(event.id);
      expect(persistedEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('should return [] when the user has no bookings', async () => {
      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(extractBookings(res.body)).toEqual([]);
    });

    it('should return only the logged-in user bookings with populated event details sorted newest first', async () => {
      const event1 = await createTestEvent({
        eventCode: 'EVT-BOOK-1',
        name: 'First Concert',
        venue: 'Arena One',
        category: 'concert',
        ticketPrice: 200,
        seatsAvailable: 20,
      });
      const event2 = await createTestEvent({
        eventCode: 'EVT-BOOK-2',
        name: 'Second Conference',
        venue: 'Hall Two',
        category: 'conference',
        ticketPrice: 400,
        seatsAvailable: 20,
      });

      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      // Ensure second booking has a strictly later bookedAt timestamp
      await new Promise((resolve) => setTimeout(resolve, 25));

      await request(app)
        .post(`/api/events/${event2.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Booking belonging to a different user (must not appear)
      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const bookings = extractBookings(res.body);
      expect(bookings).toHaveLength(2);

      // Newest first
      const firstEvent = bookings[0].event as Record<string, unknown>;
      const secondEvent = bookings[1].event as Record<string, unknown>;

      expect(firstEvent.eventCode).toBe('EVT-BOOK-2');
      expect(firstEvent.name).toBe('Second Conference');
      expect(firstEvent.venue).toBe('Hall Two');
      expect(firstEvent.category).toBe('conference');
      expect(firstEvent.dateTime).toBeDefined();
      expect(firstEvent.ticketPrice).toBe(400);

      expect(secondEvent.eventCode).toBe('EVT-BOOK-1');
      expect(String(bookings[0].user)).toBe(userId);
    });

    it('should safely return event: null if an event was deleted after booking', async () => {
      const event = await createTestEvent({
        eventCode: 'EVT-DELETED',
        seatsAvailable: 10,
        ticketPrice: 250,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      await Event.findByIdAndDelete(event.id);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const bookings = extractBookings(res.body);
      expect(bookings).toHaveLength(1);
      expect(bookings[0].event).toBeNull();
      expect(bookings[0].totalPrice).toBe(500);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const someId = new mongoose.Types.ObjectId().toString();
      const res = await request(app).post(`/api/bookings/${someId}/cancel`);
      expect(res.status).toBe(401);
    });

    it('should allow the booking owner to cancel and restore seatsAvailable', async () => {
      const event = await createTestEvent({ seatsAvailable: 10, ticketPrice: 300 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = String(extractBooking(bookRes.body).id);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(extractBooking(cancelRes.body).status).toBe('cancelled');

      const persistedEvent = await Event.findById(event.id);
      expect(persistedEvent?.seatsAvailable).toBe(10);
    });

    it('should reject cancelling another user booking with 403 (even for Admin)', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = String(extractBooking(bookRes.body).id);

      const otherUserRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${secondUserToken}`);
      expect(otherUserRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(403);

      const persistedEvent = await Event.findById(event.id);
      expect(persistedEvent?.seatsAvailable).toBe(8);
    });

    it('should reject cancelling a booking after the event has started with 400', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = String(extractBooking(bookRes.body).id);

      // Simulate the event having already started
      await Event.findByIdAndUpdate(event.id, { dateTime: pastDate(1) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.message).toBeTypeOf('string');
      expect((await Event.findById(event.id))?.seatsAvailable).toBe(8);
    });

    it('should reject cancelling an already cancelled booking and not restore seats twice', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });
      const bookingId = String(extractBooking(bookRes.body).id);

      const firstCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(firstCancel.status).toBe(200);
      expect((await Event.findById(event.id))?.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect([400, 409]).toContain(secondCancel.status);
      expect(secondCancel.body.message).toBeTypeOf('string');
      expect((await Event.findById(event.id))?.seatsAvailable).toBe(10);
    });

    it('should restore seats only ONCE on concurrent cancel requests for the same booking', async () => {
      const event = await createTestEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = String(extractBooking(bookRes.body).id);

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`),
      ]);

      const statuses = [res1.status, res2.status];
      expect(statuses.filter((s) => s === 200)).toHaveLength(1);
      expect(statuses.filter((s) => s === 400 || s === 409)).toHaveLength(1);
      expect((await Event.findById(event.id))?.seatsAvailable).toBe(10);
    });

    it('should return 404 for a non-existent booking ID and 400 for a malformed ObjectId', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      const notFoundRes = await request(app)
        .post(`/api/bookings/${nonExistentId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(notFoundRes.status).toBe(404);

      const badIdRes = await request(app)
        .post('/api/bookings/not-a-valid-id/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badIdRes.status).toBe(400);
    });
  });
});
