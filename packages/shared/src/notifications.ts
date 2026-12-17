import { z } from 'zod';
import { V } from './validation.js';
import { timeOfDaySchema } from './habit.js';

/** A browser's Web Push subscription, as `PushSubscription.toJSON()` gives it. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(256),
  }),
});
export type PushSubscriptionInput = z.input<typeof pushSubscriptionSchema>;

export const pushUnsubscribeSchema = z.object({ endpoint: z.url().max(2048) });

export const quietHoursSchema = z
  .object({ start: timeOfDaySchema, end: timeOfDaySchema })
  .refine((q) => q.start !== q.end, { message: V.quietHoursEmpty, path: ['end'] });

export const notificationSettingsSchema = z.object({
  /** Reminders at the times set on each habit. */
  remindersEnabled: z.boolean(),
  /** Evening summary of what is still unchecked (self and, for a parent, the children). */
  summaryEnabled: z.boolean(),
  summaryTime: timeOfDaySchema,
  /** No notifications in this window; it may cross midnight. */
  quietHours: quietHoursSchema.nullable(),
});
export type NotificationSettings = z.output<typeof notificationSettingsSchema>;

export const updateNotificationSettingsSchema = notificationSettingsSchema.partial();
export type UpdateNotificationSettings = z.input<typeof updateNotificationSettingsSchema>;

/** Checks a habit in from a notification button, without a session. */
export const pushActionSchema = z.object({ token: z.string().min(1).max(2048) });

/** What the service worker receives in a push message. */
export interface PushPayload {
  title: string;
  body: string;
  /** App path to open on click, e.g. /today. */
  url: string;
  /** Notifications with the same tag replace each other. */
  tag: string;
  /** Present when the notification is about one habit: lets the "Făcut" button check it in. */
  actionToken?: string;
  /** The button's label, in the recipient's language. */
  actionLabel?: string;
}

export function minutesOfDay(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h! * 60 + m!;
}

/** Whether `time` (HH:mm) falls in [start, end), a window that may cross midnight. */
export function isInQuietHours(
  time: string,
  quiet: { start: string; end: string } | null,
): boolean {
  if (!quiet) return false;
  const t = minutesOfDay(time);
  const start = minutesOfDay(quiet.start);
  const end = minutesOfDay(quiet.end);
  return start < end ? t >= start && t < end : t >= start || t < end;
}

/** Local date and time (HH:mm) of an instant in a time zone. */
export function localDateTime(instant: Date, timeZone: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}
