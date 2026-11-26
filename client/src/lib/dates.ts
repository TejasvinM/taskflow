import type { Task } from '@/types';

/**
 * Due dates are calendar dates stored as UTC midnight. We always read the
 * `YYYY-MM-DD` part directly so a date never shifts across timezones.
 */
export function dueDateKey(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : '';
}

/** Today's local calendar date as `YYYY-MM-DD`. */
export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function isOverdue(task: Pick<Task, 'dueDate' | 'status'>, now = new Date()): boolean {
  return !!task.dueDate && task.status !== 'done' && dueDateKey(task.dueDate) < todayKey(now);
}

/** Human-friendly due date: "Today", "Tomorrow", "Yesterday", or "Mar 14" / "Mar 14, 2027". */
export function formatDueDate(iso: string | null | undefined, now = new Date()): string {
  const key = dueDateKey(iso);
  if (!key) return '';
  const today = todayKey(now);
  if (key === today) return 'Today';
  if (key === addDaysKey(today, 1)) return 'Tomorrow';
  if (key === addDaysKey(today, -1)) return 'Yesterday';
  const date = new Date(`${key}T00:00:00Z`);
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  });
}

/** Relative "x ago" for timestamps (completedAt etc.). */
export function timeAgo(iso: string, now = new Date()): string {
  const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}

export const tzOffset = () => new Date().getTimezoneOffset();
