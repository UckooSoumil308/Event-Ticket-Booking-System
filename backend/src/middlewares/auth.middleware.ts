import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './error.middleware';

interface JwtPayloadShape {
  userId?: string;
  id?: string;
  email?: string;
  role?: 'user' | 'admin';
}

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
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayloadShape;
    const id = decoded.userId ?? decoded.id;

    if (!id || !decoded.email || (decoded.role !== 'user' && decoded.role !== 'admin')) {
      next(new AppError('Invalid authentication token payload', 401));
      return;
    }

    req.user = {
      id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch {
    next(new AppError('Invalid or expired authentication token', 401));
  }
};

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
