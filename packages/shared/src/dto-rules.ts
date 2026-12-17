import type { HabitDto, HabitLogDto } from './api-types.js';
import type { LogStatus } from './habit.js';
import type { HabitRule } from './recurrence.js';
import { weekdaysToMask } from './weekdays.js';

/** The scheduling rule of a habit as clients receive it. */
export function toRule(habit: HabitDto): HabitRule {
  return {
    kind: habit.kind,
    weekdaysMask: weekdaysToMask(habit.weekdays),
    timesPerWeek: habit.timesPerWeek,
    startDate: habit.startDate,
    endDate: habit.endDate,
    endedOn: habit.endedOn,
  };
}

/** Check-ins indexed as `habitId:userId` → date → status. */
export type LogIndex = Map<string, Map<string, LogStatus>>;

export function indexLogs(logs: HabitLogDto[]): LogIndex {
  const index: LogIndex = new Map();
  for (const log of logs) {
    const key = `${log.habitId}:${log.userId}`;
    let byDate = index.get(key);
    if (!byDate) index.set(key, (byDate = new Map()));
    byDate.set(log.date, log.status);
  }
  return index;
}

const EMPTY = new Map<string, LogStatus>();
export const logsOf = (index: LogIndex, habitId: string, userId: string) =>
  index.get(`${habitId}:${userId}`) ?? EMPTY;
