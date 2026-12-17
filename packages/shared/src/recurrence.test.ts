import { describe, expect, it } from 'vitest';
import type { LogStatus } from './habit.js';
import {
  countsTowardDay,
  currentStreak,
  isPendingOn,
  isLoggableOn,
  isScheduledOn,
  weekProgress,
  type HabitRule,
} from './recurrence.js';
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

// Week of Monday 14 – Sunday 20 December 2026.
describe('isScheduledOn', () => {
  it('respects the start date, end date and the day the habit ended', () => {
    expect(isScheduledOn(base, '2026-11-30')).toBe(false);
    expect(isScheduledOn(base, '2026-12-01')).toBe(true);
    expect(isScheduledOn({ ...base, endDate: '2026-12-10' }, '2026-12-11')).toBe(false);
    const ended = { ...base, endedOn: '2026-12-15' };
    expect(isScheduledOn(ended, '2026-12-14')).toBe(true);
    expect(isScheduledOn(ended, '2026-12-15')).toBe(false);
  });

  it('schedules WEEKDAYS habits only on the chosen days', () => {
    const exercise = {
      ...base,
      kind: 'WEEKDAYS' as const,
      weekdaysMask: weekdaysToMask([0, 2, 4]),
    };
    expect(isScheduledOn(exercise, '2026-12-14')).toBe(true); // Mon
    expect(isScheduledOn(exercise, '2026-12-15')).toBe(false); // Tue
    expect(isScheduledOn(exercise, '2026-12-18')).toBe(true); // Fri
  });

  it('never schedules monthly goals as daily boxes', () => {
    expect(isScheduledOn({ ...base, kind: 'MONTHLY_GOAL' }, '2026-12-14')).toBe(false);
  });
});

describe('weekProgress', () => {
  it('counts only days within the habit range', () => {
    const startsWednesday = { ...base, startDate: '2026-12-16' };
    expect(weekProgress(startsWednesday, logs({ '2026-12-16': 'DONE' }), '2026-12-17')).toEqual({
      done: 1,
      target: 5,
    });
  });

  it('caps TIMES_PER_WEEK targets', () => {
    const thrice = { ...base, kind: 'TIMES_PER_WEEK' as const, timesPerWeek: 3 };
    expect(weekProgress(thrice, logs({ '2026-12-14': 'DONE' }), '2026-12-14')).toEqual({
      done: 1,
      target: 3,
    });
  });
});

describe('currentStreak', () => {
  it('counts consecutive days and keeps today open', () => {
    const l = logs({ '2026-12-14': 'DONE', '2026-12-15': 'DONE', '2026-12-16': 'DONE' });
    expect(currentStreak(base, l, '2026-12-17')).toBe(3);
    expect(currentStreak(base, new Map([...l, ['2026-12-17', 'DONE']]), '2026-12-17')).toBe(4);
  });

  it('breaks on a missed day', () => {
    const l = logs({ '2026-12-14': 'DONE', '2026-12-16': 'DONE' });
    expect(currentStreak(base, l, '2026-12-17')).toBe(1);
  });

  it('treats skipped days as neutral', () => {
    const l = logs({ '2026-12-14': 'DONE', '2026-12-15': 'SKIPPED', '2026-12-16': 'DONE' });
    expect(currentStreak(base, l, '2026-12-17')).toBe(2);
  });

  it('ignores unscheduled days for WEEKDAYS habits', () => {
    const exercise = {
      ...base,
      kind: 'WEEKDAYS' as const,
      weekdaysMask: weekdaysToMask([0, 2, 4]),
    };
    const l = logs({
      '2026-12-09': 'DONE',
      '2026-12-11': 'DONE',
      '2026-12-14': 'DONE',
      '2026-12-16': 'DONE',
    });
    expect(currentStreak(exercise, l, '2026-12-17')).toBe(4);
  });

  it('stops at the start date', () => {
    const l = logs({ '2026-12-01': 'DONE', '2026-12-02': 'DONE' });
    expect(currentStreak(base, l, '2026-12-02')).toBe(2);
  });

  it('counts TIMES_PER_WEEK streaks in weeks', () => {
    const thrice = { ...base, kind: 'TIMES_PER_WEEK' as const, timesPerWeek: 3 };
    const l = logs({
      '2026-12-01': 'DONE',
      '2026-12-03': 'DONE',
      '2026-12-05': 'DONE', // week 49 (from Tue 1st)
      '2026-12-07': 'DONE',
      '2026-12-08': 'DONE',
      '2026-12-09': 'DONE', // week 50
      '2026-12-14': 'DONE', // week 51, in progress
    });
    expect(currentStreak(thrice, l, '2026-12-17')).toBe(2);
  });
});

describe('isLoggableOn', () => {
  it('follows the schedule for daily habits', () => {
    expect(isLoggableOn(base, '2026-12-14')).toBe(true);
    expect(isLoggableOn(base, '2026-11-30')).toBe(false);
  });

  it('logs monthly goals on the first of a month in range', () => {
    const goal = { ...base, kind: 'MONTHLY_GOAL' as const, startDate: '2026-12-10' };
    expect(isLoggableOn(goal, '2026-12-01')).toBe(true); // goal starts mid-month
    expect(isLoggableOn(goal, '2026-12-14')).toBe(false); // not the first
    expect(isLoggableOn(goal, '2026-11-01')).toBe(false); // before the start
    expect(isLoggableOn({ ...goal, endedOn: '2026-12-10' }, '2026-12-01')).toBe(false);
  });
});

describe('isPendingOn / countsTowardDay', () => {
  it('a daily habit is pending until done, and not pending when skipped', () => {
    expect(isPendingOn(base, logs({}), '2026-12-16')).toBe(true);
    expect(isPendingOn(base, logs({ '2026-12-16': 'DONE' }), '2026-12-16')).toBe(false);
    expect(countsTowardDay(base, logs({ '2026-12-16': 'DONE' }), '2026-12-16')).toBe(true);
    expect(countsTowardDay(base, logs({ '2026-12-16': 'SKIPPED' }), '2026-12-16')).toBe(false);
  });

  it('a weekdays habit is not pending on other days', () => {
    const rule = { ...base, kind: 'WEEKDAYS' as const, weekdaysMask: weekdaysToMask([0]) };
    expect(isPendingOn(rule, logs({}), '2026-12-14')).toBe(true);
    expect(isPendingOn(rule, logs({}), '2026-12-15')).toBe(false);
  });

  it('a weekly habit stops being pending once the target is met', () => {
    const rule = { ...base, kind: 'TIMES_PER_WEEK' as const, timesPerWeek: 2 };
    const twice = logs({ '2026-12-14': 'DONE', '2026-12-15': 'DONE' });
    expect(isPendingOn(rule, logs({ '2026-12-14': 'DONE' }), '2026-12-16')).toBe(true);
    expect(isPendingOn(rule, twice, '2026-12-16')).toBe(false);
    expect(countsTowardDay(rule, twice, '2026-12-16')).toBe(false);
    expect(countsTowardDay(rule, twice, '2026-12-15')).toBe(true);
  });

  it('monthly goals are never pending for a day', () => {
    expect(isPendingOn({ ...base, kind: 'MONTHLY_GOAL' }, logs({}), '2026-12-01')).toBe(false);
  });
});
