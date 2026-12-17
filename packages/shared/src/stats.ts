import { compareLocalDates, weekDates, type LocalDate } from './dates.js';
import { isScheduledOn, weeklyTarget, type HabitRule, type LogsByDate } from './recurrence.js';
import { z } from 'zod';

export interface Score {
  done: number;
  total: number;
}

export const addScores = (a: Score, b: Score): Score => ({
  done: a.done + b.done,
  total: a.total + b.total,
});

export const ZERO_SCORE: Score = { done: 0, total: 0 };

/**
 * How a habit did in the week of `monday`, counting only days up to `today`.
 * Daily and weekday habits: one point per scheduled day, "not applicable" days left out.
 * TIMES_PER_WEEK: the week's target, with check-ins beyond it not counted.
 * MONTHLY_GOAL: not scored by week.
 */
export function weekScore(
  rule: HabitRule,
  logs: LogsByDate,
  monday: LocalDate,
  today: LocalDate,
): Score {
  if (rule.kind === 'MONTHLY_GOAL') return ZERO_SCORE;
  const days = weekDates(monday).filter(
    (d) => compareLocalDates(d, today) <= 0 && isScheduledOn(rule, d),
  );
  if (rule.kind === 'TIMES_PER_WEEK') {
    const total = weeklyTarget(rule, monday);
    const done = days.filter((d) => logs.get(d) === 'DONE').length;
    return { done: Math.min(done, total), total: days.length ? total : 0 };
  }
  let done = 0;
  let total = 0;
  for (const d of days) {
    const status = logs.get(d);
    if (status === 'SKIPPED') continue;
    total++;
    if (status === 'DONE') done++;
  }
  return { done, total };
}

/** Share of a score in whole percent, or null when nothing was due. */
export const percent = (score: Score): number | null =>
  score.total ? Math.round((score.done / score.total) * 100) : null;

export const statsQuerySchema = z.object({
  profileId: z.uuid(),
  weeks: z.coerce.number().int().min(4).max(26).default(12),
});
export type StatsQuery = z.output<typeof statsQuerySchema>;
