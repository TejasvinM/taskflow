import axios, { AxiosError } from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

interface ApiErrorBody {
  error?: { message?: string; details?: Record<string, string[] | undefined> };
}

/** Extracts a user-friendly message from any error thrown by the API layer. */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof AxiosError) {
    const body = err.response?.data as ApiErrorBody | undefined;
    const details = body?.error?.details;
    if (details) {
      const first = Object.values(details).find((v) => v && v.length > 0);
      if (first?.[0] && body?.error?.message === 'Validation failed') return first[0];
    }
    if (body?.error?.message) return body.error.message;
    if (!err.response) return 'Cannot reach the server. Is the API running?';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function isUnauthorized(err: unknown): boolean {
  return err instanceof AxiosError && err.response?.status === 401;
}
