import type { HabitKind } from '@weekly-habits/shared';

export interface HabitTemplate {
  title: string;
  icon: string;
  kind: HabitKind;
  weekdays?: number[];
  timesPerWeek?: number;
  optional?: boolean;
}

/** Starting points, taken from the family's printed weekly calendar. */
export const HABIT_TEMPLATES: HabitTemplate[] = [
  { title: 'Îmi fac patul', icon: 'bed', kind: 'DAILY' },
  { title: 'Pun vasele la locul lor', icon: 'dishes', kind: 'DAILY' },
  { title: 'Citesc 30+ minute', icon: 'book', kind: 'DAILY' },
  { title: 'Petrec timp activ în aer liber', icon: 'outdoors', kind: 'DAILY' },
  { title: 'Scot gunoiul', icon: 'trash', kind: 'DAILY', optional: true },
  { title: 'Aduc apă pentru casă', icon: 'water', kind: 'DAILY', optional: true },
  { title: 'Îmi spăl dinții dimineața și seara', icon: 'teeth', kind: 'DAILY' },
  { title: 'Exerciții fizice', icon: 'exercise', kind: 'WEEKDAYS', weekdays: [0, 2, 4] },
  { title: 'Zi fără gadgeturi', icon: 'no-phone', kind: 'WEEKDAYS', weekdays: [2] },
  { title: 'Descopăr un joc nou', icon: 'game', kind: 'WEEKDAYS', weekdays: [4] },
  {
    title: '3 antrenamente pe săptămână',
    icon: 'exercise',
    kind: 'TIMES_PER_WEEK',
    timesPerWeek: 3,
  },
  { title: 'Termin o carte', icon: 'goal', kind: 'MONTHLY_GOAL' },
];
