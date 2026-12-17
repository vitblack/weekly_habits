import { describe, expect, it } from 'vitest';
import { isInQuietHours, localDateTime, notificationSettingsSchema } from './notifications.js';

describe('isInQuietHours', () => {
  it('handles a window within one day', () => {
    const quiet = { start: '13:00', end: '15:00' };
    expect(isInQuietHours('12:59', quiet)).toBe(false);
    expect(isInQuietHours('13:00', quiet)).toBe(true);
    expect(isInQuietHours('14:59', quiet)).toBe(true);
    expect(isInQuietHours('15:00', quiet)).toBe(false);
  });

  it('handles a window that crosses midnight', () => {
    const quiet = { start: '21:30', end: '07:00' };
    expect(isInQuietHours('21:29', quiet)).toBe(false);
    expect(isInQuietHours('23:00', quiet)).toBe(true);
    expect(isInQuietHours('06:59', quiet)).toBe(true);
    expect(isInQuietHours('07:00', quiet)).toBe(false);
  });

  it('is never quiet without a window', () => {
    expect(isInQuietHours('03:00', null)).toBe(false);
  });
});

describe('localDateTime', () => {
  it('converts an instant to the local date and time of a zone', () => {
    const instant = new Date('2026-12-16T22:30:00Z');
    expect(localDateTime(instant, 'Europe/Chisinau')).toEqual({
      date: '2026-12-17',
      time: '00:30',
    });
    expect(localDateTime(instant, 'America/New_York')).toEqual({
      date: '2026-12-16',
      time: '17:30',
    });
  });
});

describe('notificationSettingsSchema', () => {
  it('rejects an empty quiet window', () => {
    const result = notificationSettingsSchema.safeParse({
      remindersEnabled: true,
      summaryEnabled: true,
      summaryTime: '20:00',
      quietHours: { start: '22:00', end: '22:00' },
    });
    expect(result.success).toBe(false);
  });
});
