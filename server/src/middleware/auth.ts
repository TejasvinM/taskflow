import type { RequestHandler } from 'express';
import { AUTH_COOKIE, verifyToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import { UserModel } from '../models/User';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

/** Requires a valid JWT cookie belonging to an existing user; sets `req.userId`. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const token: unknown = req.cookies?.[AUTH_COOKIE];
    const payload = typeof token === 'string' ? verifyToken(token) : null;
    if (!payload) return next(AppError.unauthorized());

    const exists = await UserModel.exists({ _id: payload.sub });
    if (!exists) return next(AppError.unauthorized());

    req.userId = payload.sub;
    next();
  } catch (err) {
    next(err);
  }
};

/** Returns the authenticated user id; only call after `requireAuth`. */
export function getUserId(req: { userId?: string }): string {
  if (!req.userId) throw AppError.unauthorized();
  return req.userId;
}
