import type { HabitDto } from '@weekly-habits/shared';

export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'];
export const WEEKDAY_LETTER = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
export const WEEKDAY_LONG = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
export const MONTHS = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];

/** "Zilnic", "Lun, Mie, Vin", "3× pe săptămână", "Obiectiv lunar". */
export function describeSchedule(
  habit: Pick<HabitDto, 'kind' | 'weekdays' | 'timesPerWeek'>,
): string {
  switch (habit.kind) {
    case 'DAILY':
      return 'Zilnic';
    case 'WEEKDAYS':
      if (habit.weekdays.length === 5 && habit.weekdays.every((d) => d < 5))
        return 'În zilele lucrătoare';
      if (habit.weekdays.length === 2 && habit.weekdays.every((d) => d >= 5)) return 'În weekend';
      return habit.weekdays.map((d) => WEEKDAY_SHORT[d]).join(', ');
    case 'TIMES_PER_WEEK':
      return `${habit.timesPerWeek}× pe săptămână`;
    case 'MONTHLY_GOAL':
      return 'Obiectiv lunar';
  }
}

/** "17 decembrie" (and the year when it is not the current one). */
export function formatDate(date: string, withYear = false): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const year = withYear || y !== new Date().getFullYear() ? ` ${y}` : '';
  return `${d} ${MONTHS[m - 1]}${year}`;
}
