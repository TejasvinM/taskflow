import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { isProd, isTest } from '../config/env';

interface ErrorBody {
  error: { message: string; details?: unknown };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  const body: ErrorBody = { error: { message: 'Internal server error' } };

  if (err instanceof AppError) {
    status = err.statusCode;
    body.error.message = err.message;
    if (err.details !== undefined) body.error.details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    body.error.message = 'Validation failed';
    body.error.details = err.flatten().fieldErrors;
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    body.error.message = `Invalid ${err.path}`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    body.error.message = 'Validation failed';
    body.error.details = Object.fromEntries(
      Object.entries(err.errors).map(([key, value]) => [key, [value.message]]),
    );
  } else if (hasProp(err, 'code', 11000)) {
    status = 409;
    body.error.message = 'Resource already exists';
  } else if (hasProp(err, 'type', 'entity.parse.failed')) {
    status = 400;
    body.error.message = 'Malformed JSON body';
  }

  if (status >= 500) {
    if (!isTest) console.error(err);
    if (!isProd && err instanceof Error) body.error.details = err.message;
  }

  res.status(status).json(body);
}

function hasProp(err: unknown, key: string, value: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as Record<string, unknown>)[key] === value;
}
