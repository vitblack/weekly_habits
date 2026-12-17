import type { HabitKind } from '@weekly-habits/shared';
import type { Messages } from '@/i18n';

export interface HabitTemplate {
  key: keyof Messages['habits']['templates'];
  icon: string;
  kind: HabitKind;
  weekdays?: number[];
  timesPerWeek?: number;
  optional?: boolean;
}

/** Starting points, taken from the family's printed weekly calendar. Titles are translated. */
export const HABIT_TEMPLATES: HabitTemplate[] = [
  { key: 'bed', icon: 'bed', kind: 'DAILY' },
  { key: 'dishes', icon: 'dishes', kind: 'DAILY' },
  { key: 'read', icon: 'book', kind: 'DAILY' },
  { key: 'outdoors', icon: 'outdoors', kind: 'DAILY' },
  { key: 'trash', icon: 'trash', kind: 'DAILY', optional: true },
  { key: 'water', icon: 'water', kind: 'DAILY', optional: true },
  { key: 'teeth', icon: 'teeth', kind: 'DAILY' },
  { key: 'exercise', icon: 'exercise', kind: 'WEEKDAYS', weekdays: [0, 2, 4] },
  { key: 'noGadgets', icon: 'no-phone', kind: 'WEEKDAYS', weekdays: [2] },
  { key: 'newGame', icon: 'game', kind: 'WEEKDAYS', weekdays: [4] },
  { key: 'workouts', icon: 'exercise', kind: 'TIMES_PER_WEEK', timesPerWeek: 3 },
  { key: 'book', icon: 'goal', kind: 'MONTHLY_GOAL' },
];
