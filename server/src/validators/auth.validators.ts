import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(254);

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(128),
});

export const updateMeSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(80).optional(),
    theme: z.enum(['light', 'dark', 'system']).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
