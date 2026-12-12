import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { env } from '../src/config/env';
import { createTestUserAndToken } from './helpers/auth.helper';
import { clearTestDB, closeTestDB, connectTestDB } from './helpers/db.helper';

describe('Auth API (Phase 1)', () => {
  const validUser = {
    name: 'Alice Johnson',
    email: 'alice@example.com',
    password: 'Password123!',
  };

  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user, return 201, user without password, and a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.token.length).toBeGreaterThan(0);

      expect(res.body.user).toMatchObject({
        name: validUser.name,
        email: validUser.email,
        role: 'user',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, env.jwtSecret) as {
        id: string;
        email: string;
        role: string;
      };
      expect(decoded.email).toBe(validUser.email);
      expect(decoded.role).toBe('user');
    });

    it('should normalize email to lowercase and trim whitespace', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: validUser.name,
        email: '  Alice.Example@DOMAIN.COM  ',
        password: validUser.password,
      });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe('alice.example@domain.com');
    });

    it('should reject duplicate email (case-insensitive) with 409 and a clear error message', async () => {
      const firstRes = await request(app).post('/api/auth/register').send(validUser);
      expect(firstRes.status).toBe(201);

      const secondRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'ALICE@EXAMPLE.COM',
        password: 'AnotherPassword123!',
      });

      expect(secondRes.status).toBe(409);
      expect(secondRes.body.message).toBeTypeOf('string');
      expect(secondRes.body.message.length).toBeGreaterThan(0);
    });

    it('should reject missing fields with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: validUser.email,
      });

      expect(res.status).toBe(400);
    });

    it('should reject invalid email format with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: validUser.name,
        email: 'not-an-email',
        password: validUser.password,
      });

      expect(res.status).toBe(400);
    });

    it('should reject password shorter than 6 characters with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: validUser.name,
        email: validUser.email,
        password: '12345',
      });

      expect(res.status).toBe(400);
    });

    it('should prevent privilege escalation when role: "admin" is sent during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        ...validUser,
        role: 'admin',
      });

      if (res.status === 201) {
        expect(res.body.user.role).toBe('user');
      } else {
        expect([400, 403]).toContain(res.status);
      }
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validUser);
    });

    it('should log in a registered user and return 200, user without password, and a valid JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: validUser.name,
        email: validUser.email,
        role: 'user',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, env.jwtSecret) as {
        id: string;
        email: string;
        role: string;
      };
      expect(decoded.email).toBe(validUser.email);
      expect(decoded.role).toBe('user');
    });

    it('should reject wrong password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
    });

    it('should reject non-existent email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@example.com',
        password: validUser.password,
      });

      expect(res.status).toBe(401);
    });

    it('should reject missing or invalid payload with 400', async () => {
      const missingPassword = await request(app).post('/api/auth/login').send({
        email: validUser.email,
      });
      expect(missingPassword.status).toBe(400);

      const invalidEmail = await request(app).post('/api/auth/login').send({
        email: 'invalid-email',
        password: validUser.password,
      });
      expect(invalidEmail.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return 200 and the authenticated user profile with a valid Bearer token', async () => {
      const { user, token } = await createTestUserAndToken({
        name: validUser.name,
        email: validUser.email,
        password: validUser.password,
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        id: user.id,
        name: validUser.name,
        email: validUser.email,
        role: 'user',
      });
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('should return 401 when no token is provided', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('should return 401 when Authorization header format is invalid', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Token some-invalid-token');
      expect(res.status).toBe(401);
    });

    it('should return 401 when the token is malformed', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.valid.jwt');
      expect(res.status).toBe(401);
    });

    it('should return 401 when the token is expired', async () => {
      const expiredToken = jwt.sign(
        { id: '507f1f77bcf86cd799439011', email: validUser.email, role: 'user' },
        env.jwtSecret,
        { expiresIn: -1 }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
    });
  });
});
