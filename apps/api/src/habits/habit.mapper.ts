import {
  maskToWeekdays,
  type HabitDto,
  type HabitLogDto,
  type HabitRule,
} from '@weekly-habits/shared';
import type { Habit, HabitAssignee, HabitLog, HabitReminder } from '../generated/prisma/client.js';
import { fromDbDate, fromDbDateOrNull } from '../prisma/local-date.js';

export type HabitWithRelations = Habit & { assignees: HabitAssignee[]; reminders: HabitReminder[] };

export const habitInclude = {
  assignees: true,
  reminders: { orderBy: { time: 'asc' } },
} as const;

export function toHabitDto(habit: HabitWithRelations): HabitDto {
  return {
    id: habit.id,
    title: habit.title,
    description: habit.description,
    icon: habit.icon,
    color: habit.color,
    kind: habit.kind,
    weekdays: maskToWeekdays(habit.weekdaysMask),
    timesPerWeek: habit.timesPerWeek,
    optional: habit.optional,
    startDate: fromDbDate(habit.startDate),
    endDate: fromDbDateOrNull(habit.endDate),
    status: habit.status,
    endedOn: fromDbDateOrNull(habit.endedOn),
    assigneeIds: habit.assignees.map((a) => a.userId),
    reminderTimes: habit.reminders.map((r) => r.time),
    createdById: habit.createdById,
    createdAt: habit.createdAt.toISOString(),
  };
}

export function toHabitRule(habit: Habit): HabitRule {
  return {
    kind: habit.kind,
    weekdaysMask: habit.weekdaysMask,
    timesPerWeek: habit.timesPerWeek,
    startDate: fromDbDate(habit.startDate),
    endDate: fromDbDateOrNull(habit.endDate),
    endedOn: fromDbDateOrNull(habit.endedOn),
  };
}

export function toLogDto(log: HabitLog): HabitLogDto {
  return {
    habitId: log.habitId,
    userId: log.userId,
    date: fromDbDate(log.date),
    status: log.status,
  };
}
