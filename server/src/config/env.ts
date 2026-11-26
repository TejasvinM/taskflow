import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGO_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/taskflow'),
    /** DNS servers used to resolve `mongodb+srv://` SRV records (comma-separated IPs). */
    DNS_SERVERS: z.string().default('8.8.8.8,1.1.1.1'),
    JWT_SECRET: z.string().min(1).default('change-me'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    CLIENT_URL: z.string().url().default('http://localhost:5173'),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.JWT_SECRET !== 'change-me', {
    message: 'JWT_SECRET must be set to a strong secret in production',
    path: ['JWT_SECRET'],
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
