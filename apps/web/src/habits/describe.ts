import type { HabitDto } from '@weekly-habits/shared';
import type { Messages } from '@/i18n';

/** "Zilnic", "Lun, Mie, Vin", "3× pe săptămână", "Obiectiv lunar" — in the user's language. */
export function describeSchedule(
  habit: Pick<HabitDto, 'kind' | 'weekdays' | 'timesPerWeek'>,
  t: Messages,
): string {
  const s = t.habits.schedule;
  switch (habit.kind) {
    case 'DAILY':
      return s.daily;
    case 'WEEKDAYS':
      if (habit.weekdays.length === 5 && habit.weekdays.every((d) => d < 5)) return s.workdays;
      if (habit.weekdays.length === 2 && habit.weekdays.every((d) => d >= 5)) return s.weekend;
      return habit.weekdays.map((d) => t.dates.weekdaysShort[d]).join(', ');
    case 'TIMES_PER_WEEK':
      return s.timesPerWeek(habit.timesPerWeek ?? 1);
    case 'MONTHLY_GOAL':
      return s.monthly;
  }
}

/** "17 decembrie" / "December 17", with the year when it is not the current one. */
export function formatDate(date: string, t: Messages, withYear = false): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const dayMonth = t.dates.dayMonth(d, t.dates.months[m - 1]!);
  return withYear || y !== new Date().getFullYear() ? `${dayMonth} ${y}` : dayMonth;
}
