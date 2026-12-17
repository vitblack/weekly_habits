import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  isLocalDate,
  isoWeek,
  startOfIsoWeek,
  todayInTimeZone,
  weekDates,
  weekdayIndex,
} from './dates.js';

describe('dates', () => {
  it('validates local dates', () => {
    expect(isLocalDate('2026-12-17')).toBe(true);
    expect(isLocalDate('2026-02-29')).toBe(false);
    expect(isLocalDate('2028-02-29')).toBe(true);
    expect(isLocalDate('2026-1-01')).toBe(false);
  });

  it('adds days across months, years and DST changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // EU DST starts 29 March
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2); // EU DST ends 25 October
  });

  it('treats Monday as the first day of the week', () => {
    expect(weekdayIndex('2026-12-14')).toBe(0); // Monday
    expect(weekdayIndex('2026-12-20')).toBe(6); // Sunday
    expect(startOfIsoWeek('2026-12-20')).toBe('2026-12-14');
    expect(weekDates('2026-12-17')).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
  });

  it('computes ISO week numbers, including year boundaries', () => {
    expect(isoWeek('2026-12-17')).toEqual({ year: 2026, week: 51 });
    expect(isoWeek('2026-01-01')).toEqual({ year: 2026, week: 1 }); // Thursday
    expect(isoWeek('2027-01-01')).toEqual({ year: 2026, week: 53 }); // Friday
    expect(isoWeek('2024-12-30')).toEqual({ year: 2025, week: 1 });
  });

  it("returns today's date in a given time zone", () => {
    const lateEvening = new Date('2026-12-17T22:30:00Z');
    expect(todayInTimeZone('Europe/Chisinau', lateEvening)).toBe('2026-12-18');
    expect(todayInTimeZone('America/New_York', lateEvening)).toBe('2026-12-17');
  });
});
