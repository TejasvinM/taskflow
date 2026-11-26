import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/AppError';

type Source = 'body' | 'query' | 'params';

/**
 * Validates (and coerces) a request part with a Zod schema.
 * The parsed value is stored on `res.locals[source]` so handlers get typed, cleaned data.
 */
export const validate =
  (schema: ZodTypeAny, source: Source = 'body'): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const flat = result.error.flatten();
      const details =
        Object.keys(flat.fieldErrors).length > 0
          ? flat.fieldErrors
          : { [source]: flat.formErrors };
      return next(AppError.badRequest('Validation failed', details));
    }
    res.locals[source] = result.data;
    if (source === 'body') req.body = result.data;
    next();
  };
