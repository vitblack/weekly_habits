import { fromUtcDate, toUtcDate, type LocalDate } from '@weekly-habits/shared';

/** `@db.Date` columns arrive as JS Dates at UTC midnight. */
export const dbDate = (date: LocalDate): Date => toUtcDate(date);
export const fromDbDate = (date: Date): LocalDate => fromUtcDate(date);
export const fromDbDateOrNull = (date: Date | null): LocalDate | null =>
  date ? fromUtcDate(date) : null;
