import { z } from 'zod';
import { isLocalDate } from './dates.js';

export const HABIT_KINDS = ['DAILY', 'WEEKDAYS', 'TIMES_PER_WEEK', 'MONTHLY_GOAL'] as const;
export type HabitKind = (typeof HABIT_KINDS)[number];

/** ACTIVE: being built. ESTABLISHED: marked as formed ("implementată"). ARCHIVED: dropped. */
export const HABIT_STATUSES = ['ACTIVE', 'ESTABLISHED', 'ARCHIVED'] as const;
export type HabitStatus = (typeof HABIT_STATUSES)[number];

/** SKIPPED is "nu a fost cazul" for optional habits: it neither counts nor breaks a streak. */
export const LOG_STATUSES = ['DONE', 'SKIPPED'] as const;
export type LogStatus = (typeof LOG_STATUSES)[number];

export const localDateSchema = z.string().refine(isLocalDate, 'Dată invalidă (YYYY-MM-DD)');
export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Oră invalidă (HH:mm)');
export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Culoare invalidă');

const habitFields = {
  title: z.string().trim().min(1, 'Titlul este obligatoriu').max(80),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(16).optional(),
  color: hexColorSchema.optional(),
  kind: z.enum(HABIT_KINDS),
  /** Monday = 0 … Sunday = 6. Required for WEEKDAYS. */
  weekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  /** Required for TIMES_PER_WEEK. */
  timesPerWeek: z.number().int().min(1).max(7).optional(),
  /** "dacă este nevoie": may be marked as not applicable for a day. */
  optional: z.boolean().default(false),
  startDate: localDateSchema,
  endDate: localDateSchema.optional(),
  /** Profiles that follow this habit; at least one. */
  assigneeIds: z.array(z.uuid()).min(1, 'Alege cel puțin o persoană'),
  reminderTimes: z.array(timeOfDaySchema).max(6).default([]),
};

type HabitShape = {
  kind?: HabitKind | undefined;
  weekdays?: number[] | undefined;
  timesPerWeek?: number | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
};

function checkHabitRules(habit: HabitShape, ctx: z.RefinementCtx) {
  if (habit.kind === 'WEEKDAYS' && !habit.weekdays?.length) {
    ctx.addIssue({ code: 'custom', path: ['weekdays'], message: 'Alege cel puțin o zi' });
  }
  if (habit.kind === 'TIMES_PER_WEEK' && !habit.timesPerWeek) {
    ctx.addIssue({
      code: 'custom',
      path: ['timesPerWeek'],
      message: 'Alege de câte ori pe săptămână',
    });
  }
  if (habit.startDate && habit.endDate && habit.endDate < habit.startDate) {
    ctx.addIssue({
      code: 'custom',
      path: ['endDate'],
      message: 'Data de sfârșit este înaintea datei de început',
    });
  }
}

export const createHabitSchema = z.object(habitFields).superRefine(checkHabitRules);
export type CreateHabitInput = z.input<typeof createHabitSchema>;
export type CreateHabit = z.output<typeof createHabitSchema>;

export const updateHabitSchema = z
  .object(habitFields)
  .partial()
  .extend({ endDate: localDateSchema.nullable().optional() })
  .superRefine((habit, ctx) =>
    checkHabitRules({ ...habit, endDate: habit.endDate ?? undefined }, ctx),
  );
export type UpdateHabitInput = z.input<typeof updateHabitSchema>;

export const habitStatusChangeSchema = z.object({ status: z.enum(HABIT_STATUSES) });

export const checkInSchema = z.object({
  userId: z.uuid(),
  date: localDateSchema,
  status: z.enum(LOG_STATUSES).default('DONE'),
});
export type CheckInInput = z.input<typeof checkInSchema>;

/** Comma-separated profile ids; absent means every profile the caller manages. */
const profileIdsParam = z
  .string()
  .optional()
  .transform((v) => (v ? v.split(',').filter(Boolean) : undefined))
  .pipe(z.array(z.uuid()).optional());

export const profileFilterSchema = z.object({ profileIds: profileIdsParam });

/** The printed weekly calendar as a PDF: any day of the week, some profiles, blank or filled. */
export const printQuerySchema = z.object({
  week: localDateSchema,
  profileIds: profileIdsParam,
  filled: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});
export type PrintQuery = z.output<typeof printQuerySchema>;

/** Habits and check-ins for some profiles over a date range (at most ~2 months). */
export const trackerQuerySchema = z
  .object({ from: localDateSchema, to: localDateSchema, profileIds: profileIdsParam })
  .refine((q) => q.from <= q.to, { message: 'from după to', path: ['to'] })
  .refine((q) => (Date.parse(q.to) - Date.parse(q.from)) / 86_400_000 <= 62, {
    message: 'Interval prea mare (max. 62 de zile)',
    path: ['to'],
  });
export type TrackerQuery = z.output<typeof trackerQuerySchema>;

export const deleteCheckInSchema = checkInSchema.pick({ userId: true, date: true });
