/**
 * Days of the week as a 7-bit mask: bit 0 = Monday … bit 6 = Sunday.
 * Stored as one integer in the database; the API speaks arrays of indexes.
 */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const ALL_WEEKDAYS_MASK = 0b1111111;

export function weekdaysToMask(days: readonly number[]): number {
  return days.reduce((mask, day) => mask | (1 << day), 0);
}

export function maskToWeekdays(mask: number): Weekday[] {
  return WEEKDAYS.filter((day) => maskIncludes(mask, day));
}

export function maskIncludes(mask: number, day: number): boolean {
  return (mask & (1 << day)) !== 0;
}
