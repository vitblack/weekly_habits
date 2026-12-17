import { describe, expect, it } from 'vitest';
import type { LogStatus } from './habit.js';
import type { HabitRule } from './recurrence.js';
import { percent, weekScore } from './stats.js';
import { weekdaysToMask } from './weekdays.js';

const base: HabitRule = {
  kind: 'DAILY',
  weekdaysMask: 0,
  timesPerWeek: null,
  startDate: '2026-12-01',
  endDate: null,
  endedOn: null,
};
const logs = (entries: Record<string, LogStatus>) => new Map(Object.entries(entries));
const MONDAY = '2026-12-14';

describe('weekScore', () => {
  it('scores a daily habit only up to today, leaving out skipped days', () => {
    const l = logs({ '2026-12-14': 'DONE', '2026-12-15': 'SKIPPED', '2026-12-16': 'DONE' });
    expect(weekScore(base, l, MONDAY, '2026-12-17')).toEqual({ done: 2, total: 3 });
    expect(weekScore(base, l, MONDAY, '2026-12-20')).toEqual({ done: 2, total: 6 });
  });

  it('scores a weekdays habit on its days only', () => {
    const rule = { ...base, kind: 'WEEKDAYS' as const, weekdaysMask: weekdaysToMask([0, 2, 4]) };
    expect(weekScore(rule, logs({ '2026-12-14': 'DONE' }), MONDAY, '2026-12-20')).toEqual({
      done: 1,
      total: 3,
    });
  });

  it('caps a weekly habit at its target', () => {
    const rule = { ...base, kind: 'TIMES_PER_WEEK' as const, timesPerWeek: 2 };
    const l = logs({ '2026-12-14': 'DONE', '2026-12-15': 'DONE', '2026-12-16': 'DONE' });
    expect(weekScore(rule, l, MONDAY, '2026-12-20')).toEqual({ done: 2, total: 2 });
  });

  it('does not score a week before the habit started', () => {
    expect(weekScore(base, logs({}), '2026-11-23', '2026-12-20')).toEqual({ done: 0, total: 0 });
  });

  it('gives no percentage when nothing was due', () => {
    expect(percent({ done: 0, total: 0 })).toBeNull();
    expect(percent({ done: 2, total: 3 })).toBe(67);
  });
});
