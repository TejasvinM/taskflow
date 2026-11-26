import { cn } from '@/lib/utils';

export const controlClass = (hasError?: boolean) =>
  cn(
    'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400',
    'focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500',
    'disabled:cursor-not-allowed disabled:opacity-60',
    'dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
    hasError ? 'border-red-500 dark:border-red-500' : 'border-slate-300 dark:border-slate-700',
  );

export const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;
