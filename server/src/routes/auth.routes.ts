import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { loginSchema, registerSchema, updateMeSchema } from '../validators/auth.validators';
import * as auth from '../controllers/auth.controller';

const router = Router();

// Throttle credential endpoints to slow down brute-force attempts.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest,
  handler: (_req, res) => {
    res.status(429).json({ error: { message: 'Too many attempts, please try again later' } });
  },
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(auth.register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(auth.login));
router.post('/logout', asyncHandler(auth.logout));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.patch('/me', requireAuth, validate(updateMeSchema), asyncHandler(auth.updateMe));

export default router;
