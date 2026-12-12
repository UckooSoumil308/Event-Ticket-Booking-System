import { NextFunction, Request, Response } from 'express';
import jwt, { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../models/user.model';
import { AppError } from './error.middleware';

interface JwtPayloadShape {
  userId?: unknown;
  id?: unknown;
  email?: unknown;
  role?: unknown;
}

const isUserRole = (value: unknown): value is UserRole =>
  value === 'user' || value === 'admin';

/**
 * Verifies the Bearer JWT from the Authorization header and attaches `req.user`.
 * Rejects missing, malformed, or expired tokens with HTTP 401.
 */
export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Authentication required', 401));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError('Authentication token is missing', 401));
    return;
  }

  try {
    const verified = jwt.verify(token, env.jwtSecret);
    if (typeof verified !== 'object' || verified === null) {
      next(new AppError('Invalid authentication token payload', 401));
      return;
    }

    const payload = verified as JwtPayloadShape;
    const rawId = payload.userId ?? payload.id;

    if (
      typeof rawId !== 'string' ||
      rawId.length === 0 ||
      typeof payload.email !== 'string' ||
      !isUserRole(payload.role)
    ) {
      next(new AppError('Invalid authentication token payload', 401));
      return;
    }

    req.user = {
      id: rawId,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      next(new AppError('Authentication token has expired', 401));
      return;
    }
    if (err instanceof JsonWebTokenError) {
      next(new AppError('Invalid authentication token', 401));
      return;
    }
    next(new AppError('Invalid or expired authentication token', 401));
  }
};

/**
 * Ensures the authenticated user has the 'admin' role.
 * Rejects unauthenticated requests with 401 and non-admin users with 403.
 */
export const requireAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if (req.user.role !== 'admin') {
    next(new AppError('Admin access required', 403));
    return;
  }

  next();
};
