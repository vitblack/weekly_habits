import {
  addDays,
  compareLocalDates,
  startOfIsoWeek,
  startOfMonth,
  weekDates,
  weekdayIndex,
  type LocalDate,
} from './dates.js';
import type { HabitKind, LogStatus } from './habit.js';
import { maskIncludes } from './weekdays.js';

/** The parts of a habit that decide on which days it is due. */
export interface HabitRule {
  kind: HabitKind;
  weekdaysMask: number;
  timesPerWeek: number | null;
  startDate: LocalDate;
  endDate: LocalDate | null;
  /**
   * The day the habit stopped (marked established or archived). Past weeks keep
   * showing it as it was; from this day on it is no longer due.
   */
  endedOn: LocalDate | null;
}

/** A habit's check-ins for one person, by date. */
export type LogsByDate = ReadonlyMap<LocalDate, LogStatus>;

export function isWithinRange(rule: HabitRule, date: LocalDate): boolean {
  if (compareLocalDates(date, rule.startDate) < 0) return false;
  if (rule.endDate && compareLocalDates(date, rule.endDate) > 0) return false;
  if (rule.endedOn && compareLocalDates(date, rule.endedOn) >= 0) return false;
  return true;
}

/**
 * Whether the habit shows up as a box to tick on `date`.
 * TIMES_PER_WEEK habits can be done on any day of the week; MONTHLY_GOAL is not a daily box.
 */
export function isScheduledOn(rule: HabitRule, date: LocalDate): boolean {
  if (!isWithinRange(rule, date)) return false;
  switch (rule.kind) {
    case 'DAILY':
    case 'TIMES_PER_WEEK':
      return true;
    case 'WEEKDAYS':
      return maskIncludes(rule.weekdaysMask, weekdayIndex(date));
    case 'MONTHLY_GOAL':
      return false;
  }
}

/**
 * Whether a check-in may be recorded on `date`. Monthly goals are ticked once per
 * month, on the first of the month, when any day of that month is in range.
 */
export function isLoggableOn(rule: HabitRule, date: LocalDate): boolean {
  if (rule.kind !== 'MONTHLY_GOAL') return isScheduledOn(rule, date);
  if (date !== startOfMonth(date)) return false;
  const monthEnd = addDays(startOfMonth(addDays(date, 31)), -1);
  const firstDay = compareLocalDates(rule.startDate, date) > 0 ? rule.startDate : date;
  return compareLocalDates(firstDay, monthEnd) <= 0 && isWithinRange(rule, firstDay);
}

/** How many check-ins make a week complete. */
export function weeklyTarget(rule: HabitRule, anyDateInWeek: LocalDate): number {
  const days = weekDates(anyDateInWeek).filter((d) => isWithinRange(rule, d));
  switch (rule.kind) {
    case 'DAILY':
      return days.length;
    case 'WEEKDAYS':
      return days.filter((d) => maskIncludes(rule.weekdaysMask, weekdayIndex(d))).length;
    case 'TIMES_PER_WEEK':
      return Math.min(rule.timesPerWeek ?? 1, days.length);
    case 'MONTHLY_GOAL':
      return 0;
  }
}

export interface WeekProgress {
  done: number;
  target: number;
}

export function weekProgress(
  rule: HabitRule,
  logs: LogsByDate,
  anyDateInWeek: LocalDate,
): WeekProgress {
  const done = weekDates(anyDateInWeek).filter(
    (d) => isScheduledOn(rule, d) && logs.get(d) === 'DONE',
  ).length;
  return { done, target: weeklyTarget(rule, anyDateInWeek) };
}

const MAX_LOOKBACK_DAYS = 3 * 366;

/**
 * Current streak as of `today`.
 *
 * DAILY / WEEKDAYS: consecutive scheduled days done, in days. Today counts when done
 * but does not break the streak while it is still open. A SKIPPED day is neutral.
 *
 * TIMES_PER_WEEK: consecutive weeks that reached the target, in weeks. The current
 * week counts once reached and never breaks the streak while still in progress.
 *
 * MONTHLY_GOAL: no streak.
 */
export function currentStreak(rule: HabitRule, logs: LogsByDate, today: LocalDate): number {
  if (rule.kind === 'MONTHLY_GOAL') return 0;
  if (rule.kind === 'TIMES_PER_WEEK') return weeklyStreak(rule, logs, today);

  let streak = 0;
  for (let i = 0; i < MAX_LOOKBACK_DAYS; i++) {
    const date = addDays(today, -i);
    if (compareLocalDates(date, rule.startDate) < 0) break;
    if (!isScheduledOn(rule, date)) continue;
    const status = logs.get(date);
    if (status === 'DONE') streak++;
    else if (status === 'SKIPPED') continue;
    else if (i === 0)
      continue; // today is still open
    else break;
  }
  return streak;
}

function weeklyStreak(rule: HabitRule, logs: LogsByDate, today: LocalDate): number {
  let streak = 0;
  let monday = startOfIsoWeek(today);
  for (let w = 0; w < MAX_LOOKBACK_DAYS / 7; w++, monday = addDays(monday, -7)) {
    if (compareLocalDates(addDays(monday, 6), rule.startDate) < 0) break;
    const { done, target } = weekProgress(rule, logs, monday);
    if (target > 0 && done >= target) streak++;
    else if (w === 0)
      continue; // this week is still open
    else break;
  }
  return streak;
}

/**
 * Whether the habit counts toward the day's progress on `date`: it is scheduled, not
 * marked "not applicable", and — for TIMES_PER_WEEK — the week's target is not already
 * met by other days.
 */
export function countsTowardDay(rule: HabitRule, logs: LogsByDate, date: LocalDate): boolean {
  if (!isScheduledOn(rule, date)) return false;
  const status = logs.get(date);
  if (status === 'SKIPPED') return false;
  if (rule.kind !== 'TIMES_PER_WEEK') return true;
  const { done, target } = weekProgress(rule, logs, date);
  return done < target || status === 'DONE';
}

/** Whether the habit is still to be done on `date`. */
export function isPendingOn(rule: HabitRule, logs: LogsByDate, date: LocalDate): boolean {
  return countsTowardDay(rule, logs, date) && logs.get(date) !== 'DONE';
}
