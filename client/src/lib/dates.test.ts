import { dueDateKey, formatDueDate, isOverdue, todayKey } from './dates';

const now = new Date(2025, 2, 14, 12, 0, 0); // local Mar 14 2025, noon

describe('date helpers', () => {
  it('reads the calendar date straight from the ISO string', () => {
    expect(dueDateKey('2025-03-14T00:00:00.000Z')).toBe('2025-03-14');
    expect(dueDateKey(null)).toBe('');
    expect(todayKey(now)).toBe('2025-03-14');
  });

  it('formats relative due dates', () => {
    expect(formatDueDate('2025-03-14T00:00:00.000Z', now)).toBe('Today');
    expect(formatDueDate('2025-03-15T00:00:00.000Z', now)).toBe('Tomorrow');
    expect(formatDueDate('2025-03-13T00:00:00.000Z', now)).toBe('Yesterday');
    expect(formatDueDate('2025-04-02T00:00:00.000Z', now)).toMatch(/Apr|4/);
    expect(formatDueDate('2026-04-02T00:00:00.000Z', now)).toMatch(/2026/);
  });

  it('flags overdue tasks unless they are done', () => {
    expect(isOverdue({ dueDate: '2025-03-13T00:00:00.000Z', status: 'todo' }, now)).toBe(true);
    expect(isOverdue({ dueDate: '2025-03-14T00:00:00.000Z', status: 'todo' }, now)).toBe(false);
    expect(isOverdue({ dueDate: '2025-03-13T00:00:00.000Z', status: 'done' }, now)).toBe(false);
    expect(isOverdue({ dueDate: null, status: 'todo' }, now)).toBe(false);
  });
});
