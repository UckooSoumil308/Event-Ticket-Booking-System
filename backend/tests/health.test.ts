import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';

describe('Health & Database Smoke Test', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('should return 200 and { status: "ok" } from GET /api/health', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('should be connected to the MongoDB Atlas test database', () => {
    expect(mongoose.connection.readyState).toBe(1);
  });
});
