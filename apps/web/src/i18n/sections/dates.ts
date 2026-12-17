import { section } from '../section';

/** Romanian: "2 zile" but "20 de zile" — "de" from 20 on, except 101–119 and so on. */
const roCount = (n: number, one: string, many: string) => {
  if (n === 1) return `1 ${one}`;
  const rest = n % 100;
  return `${n} ${rest === 0 || rest >= 20 ? 'de ' : ''}${many}`;
};
const enCount = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const dates = section({
  ro: {
    months: [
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
    ],
    weekdaysLong: ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'],
    weekdaysShort: ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'],
    weekdayLetters: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    /** "17 decembrie" */
    dayMonth: (day: number, month: string) => `${day} ${month}`,
    /** "Joi, 17 decembrie 2026" */
    fullDate: (weekday: string, day: number, month: string, year: number) =>
      `${weekday}, ${day} ${month} ${year}`,
    today: 'Azi',
    yesterday: 'Ieri',
    days: (n: number) => roCount(n, 'zi', 'zile'),
    weeks: (n: number) => roCount(n, 'săptămână', 'săptămâni'),
    years: (n: number) => roCount(n, 'an', 'ani'),
  },
  en: {
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    weekdaysLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weekdayLetters: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    dayMonth: (day: number, month: string) => `${month} ${day}`,
    fullDate: (weekday: string, day: number, month: string, year: number) =>
      `${weekday}, ${month} ${day}, ${year}`,
    today: 'Today',
    yesterday: 'Yesterday',
    days: (n: number) => enCount(n, 'day', 'days'),
    weeks: (n: number) => enCount(n, 'week', 'weeks'),
    years: (n: number) => enCount(n, 'year', 'years'),
  },
});
