/**
 * Calendar dates without a time of day, written as `YYYY-MM-DD`.
 *
 * A check-in belongs to the user's local day, not to a UTC instant: ticking a habit
 * at 23:30 in Chișinău must not land on the next day. All date math here works on
 * these strings through UTC midnight, so it never depends on the server's time zone
 * or on daylight-saving changes.
 */
export type LocalDate = string;

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isLocalDate(value: string): value is LocalDate {
  const match = LOCAL_DATE_RE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** UTC midnight of a local date. Only for arithmetic, never for display in a time zone. */
export function toUtcDate(date: LocalDate): Date {
  if (!isLocalDate(date)) throw new RangeError(`Invalid local date: ${date}`);
  return new Date(`${date}T00:00:00.000Z`);
}

export function fromUtcDate(date: Date): LocalDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromUtcDate(new Date(toUtcDate(date).getTime() + days * DAY_MS));
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function diffDays(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / DAY_MS);
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Day of the week with Monday = 0 … Sunday = 6. */
export function weekdayIndex(date: LocalDate): number {
  return (toUtcDate(date).getUTCDay() + 6) % 7;
}

export function startOfIsoWeek(date: LocalDate): LocalDate {
  return addDays(date, -weekdayIndex(date));
}

/** The seven dates, Monday to Sunday, of the week that contains `date`. */
export function weekDates(date: LocalDate): LocalDate[] {
  const monday = startOfIsoWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** ISO 8601 week number and its week-numbering year (which can differ from the calendar year). */
export function isoWeek(date: LocalDate): { year: number; week: number } {
  const thursday = addDays(date, 3 - weekdayIndex(date));
  const year = toUtcDate(thursday).getUTCFullYear();
  const week = Math.floor(diffDays(`${year}-01-01`, thursday) / 7) + 1;
  return { year, week };
}

export function startOfMonth(date: LocalDate): LocalDate {
  return `${date.slice(0, 7)}-01`;
}

/** Today's date in an IANA time zone, e.g. `Europe/Chisinau`. */
export function todayInTimeZone(timeZone: string, now: Date = new Date()): LocalDate {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}
