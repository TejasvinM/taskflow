import { describe, expect, it } from 'vitest';
import { escapeRegex, startOfClientDay, startOfClientWeek } from '../src/utils/dates';

describe('date helpers', () => {
  it("startOfClientDay uses the client's local calendar date", () => {
    // 2025-03-14 03:00 UTC is still 2025-03-13 in New York (UTC-5 => offset +300).
    const now = new Date('2025-03-14T03:00:00Z');
    expect(startOfClientDay(0, now).toISOString()).toBe('2025-03-14T00:00:00.000Z');
    expect(startOfClientDay(300, now).toISOString()).toBe('2025-03-13T00:00:00.000Z');
    // ...and already 2025-03-14 in Tokyo (UTC+9 => offset -540).
    expect(startOfClientDay(-540, now).toISOString()).toBe('2025-03-14T00:00:00.000Z');
  });

  it('startOfClientWeek returns local Monday midnight as a real instant', () => {
    // Friday 2025-03-14 12:00 UTC -> Monday 2025-03-10 00:00 UTC.
    const now = new Date('2025-03-14T12:00:00Z');
    expect(startOfClientWeek(0, now).toISOString()).toBe('2025-03-10T00:00:00.000Z');
    // In UTC-5 Monday midnight local is 05:00 UTC.
    expect(startOfClientWeek(300, now).toISOString()).toBe('2025-03-10T05:00:00.000Z');
    // A Sunday belongs to the week that started the previous Monday.
    expect(startOfClientWeek(0, new Date('2025-03-16T12:00:00Z')).toISOString()).toBe(
      '2025-03-10T00:00:00.000Z',
    );
  });

  it('escapeRegex escapes special characters', () => {
    expect(escapeRegex('a.b*c')).toBe('a\\.b\\*c');
  });
});
