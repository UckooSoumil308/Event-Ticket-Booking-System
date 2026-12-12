import express, { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { env } from '../src/config/env';
import { authenticate, requireAdmin } from '../src/middlewares/auth.middleware';
import { errorHandler } from '../src/middlewares/error.middleware';

const createTestApp = () => {
  const testApp = express();
  testApp.use(express.json());

  testApp.get('/protected', authenticate, (req: Request, res: Response) => {
    res.status(200).json({ user: (req as Request & { user?: unknown }).user });
  });

  testApp.get('/admin', authenticate, requireAdmin, (req: Request, res: Response) => {
    res.status(200).json({
      message: 'admin access granted',
      user: (req as Request & { user?: unknown }).user,
    });
  });

  testApp.use(errorHandler);
  return testApp;
};

describe('Auth Middlewares (Phase 1)', () => {
  const testApp = createTestApp();

  const signToken = (payload: { id: string; email: string; role: 'user' | 'admin' }) =>
    jwt.sign(payload, env.jwtSecret, { expiresIn: '1h' });

  describe('authenticate', () => {
    it('should reject requests with no Authorization header with 401', async () => {
      const res = await request(testApp).get('/protected');
      expect(res.status).toBe(401);
    });

    it('should reject requests with invalid Authorization header format with 401', async () => {
      const res = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Basic abc123');
      expect(res.status).toBe(401);
    });

    it('should reject requests with a malformed token with 401', async () => {
      const res = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('should reject requests with an expired token with 401', async () => {
      const expiredToken = jwt.sign(
        { id: '507f1f77bcf86cd799439011', email: 'user@example.com', role: 'user' },
        env.jwtSecret,
        { expiresIn: -1 }
      );

      const res = await request(testApp)
        .get('/protected')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
    });

    it('should attach req.user (id, email, role) for a valid token', async () => {
      const payload = {
        id: '507f1f77bcf86cd799439011',
        email: 'user@example.com',
        role: 'user' as const,
      };
      const token = signToken(payload);

      const res = await request(testApp)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject(payload);
    });
  });

  describe('requireAdmin', () => {
    it('should allow requests when req.user.role is "admin" with 200', async () => {
      const token = signToken({
        id: '507f1f77bcf86cd799439012',
        email: 'admin@example.com',
        role: 'admin',
      });

      const res = await request(testApp)
        .get('/admin')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('admin');
    });

    it('should reject requests when req.user.role is "user" with 403', async () => {
      const token = signToken({
        id: '507f1f77bcf86cd799439013',
        email: 'user@example.com',
        role: 'user',
      });

      const res = await request(testApp)
        .get('/admin')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
