import { Injectable } from '@nestjs/common';
import {
  countsTowardDay,
  isInQuietHours,
  isPendingOn,
  localDateTime,
  startOfIsoWeek,
  todayInTimeZone,
  type LocalDate,
  type LogStatus,
  type PushPayload,
} from '@weekly-habits/shared';
import type { Habit } from '../generated/prisma/client.js';
import { toHabitRule } from '../habits/habit.mapper.js';
import { dbDate, fromDbDate } from '../prisma/local-date.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActionTokens } from './action-token.js';

export interface PlannedNotification {
  /** Same key → same notification; the scheduler sends each key once. */
  key: string;
  userId: string;
  payload: PushPayload;
  ttlSeconds: number;
}

type LocalNow = Map<string, { date: LocalDate; time: string }>;
type QuietWindow = { quietStart: string | null; quietEnd: string | null };

const quietHours = (u: QuietWindow) =>
  u.quietStart && u.quietEnd ? { start: u.quietStart, end: u.quietEnd } : null;

/** "a, b și c" / "a, b, c și încă 2". */
function listTitles(titles: string[], max = 3): string {
  if (titles.length <= max) {
    return titles.length > 1
      ? `${titles.slice(0, -1).join(', ')} și ${titles.at(-1)}`
      : (titles[0] ?? '');
  }
  return `${titles.slice(0, max).join(', ')} și încă ${titles.length - max}`;
}

/** Decides which notifications are due at a given minute. Reads only; sends nothing. */
@Injectable()
export class NotificationPlanner {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actions: ActionTokens,
  ) {}

  async plan(instant: Date): Promise<PlannedNotification[]> {
    // Only people with a device can be notified; their time zones decide what "now" is.
    const zones = await this.prisma.user.findMany({
      where: { pushSubscriptions: { some: {} } },
      distinct: ['timezone'],
      select: { timezone: true },
    });
    if (!zones.length) return [];
    const now: LocalNow = new Map(
      zones.map(({ timezone }) => [timezone, localDateTime(instant, timezone)]),
    );
    return [...(await this.reminders(now)), ...(await this.summaries(now, instant))];
  }

  /** One notification per person and reminder time, listing what is still to do. */
  private async reminders(now: LocalNow): Promise<PlannedNotification[]> {
    const reminders = await this.prisma.habitReminder.findMany({
      where: {
        OR: [...now].map(([timezone, { time }]) => ({
          time,
          habit: { status: 'ACTIVE', assignees: { some: { user: { timezone } } } },
        })),
      },
      include: {
        habit: {
          include: {
            assignees: {
              include: {
                user: {
                  select: {
                    id: true,
                    timezone: true,
                    remindersEnabled: true,
                    quietStart: true,
                    quietEnd: true,
                    _count: { select: { pushSubscriptions: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    const due = new Map<
      string,
      { userId: string; date: LocalDate; time: string; habits: Habit[] }
    >();
    for (const reminder of reminders) {
      for (const { user } of reminder.habit.assignees) {
        const local = now.get(user.timezone);
        if (!local || local.time !== reminder.time) continue;
        if (!user.remindersEnabled || !user._count.pushSubscriptions) continue;
        if (isInQuietHours(local.time, quietHours(user))) continue;
        const key = `r-${user.id}-${local.date}-${local.time.replace(':', '')}`;
        const entry = due.get(key) ?? { userId: user.id, ...local, habits: [] };
        entry.habits.push(reminder.habit);
        due.set(key, entry);
      }
    }
    if (!due.size) return [];

    const logs = await this.logsFor(
      [...due.values()].flatMap((d) => d.habits.map((h) => ({ habitId: h.id, userId: d.userId }))),
      [...due.values()].map((d) => d.date),
    );

    const planned: PlannedNotification[] = [];
    for (const [key, { userId, date, time, habits }] of due) {
      const pending = habits
        .filter((h) => isPendingOn(toHabitRule(h), logs.of(h.id, userId), date))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.getTime() - b.createdAt.getTime());
      if (!pending.length) continue;
      const [only] = pending;
      const payload: PushPayload =
        pending.length === 1 && only
          ? {
              title: only.title,
              body: 'E momentul pentru această deprindere. Bifeaz-o când e gata.',
              url: '/today',
              tag: `reminder-${date}-${time}`,
              actionToken: await this.actions.sign({ userId, habitId: only.id, date }),
            }
          : {
              title: `Ai ${pending.length} deprinderi de făcut`,
              body: listTitles(pending.map((h) => h.title)),
              url: '/today',
              tag: `reminder-${date}-${time}`,
            };
      planned.push({ key, userId, payload, ttlSeconds: 60 * 60 });
    }
    return planned;
  }

  /** Evening summary for adults: what is still unchecked today, theirs and their children's. */
  private async summaries(now: LocalNow, instant: Date): Promise<PlannedNotification[]> {
    const users = await this.prisma.user.findMany({
      where: {
        kind: 'ADULT',
        summaryEnabled: true,
        pushSubscriptions: { some: {} },
        OR: [...now].map(([timezone, { time }]) => ({ timezone, summaryTime: time })),
      },
      include: {
        membership: { include: { family: { include: { members: { include: { user: true } } } } } },
      },
    });
    const recipients = users.filter(
      (u) => !isInQuietHours(now.get(u.timezone)!.time, quietHours(u)),
    );
    if (!recipients.length) return [];

    const profilesOf = (user: (typeof recipients)[number]) => {
      const role = user.membership?.role;
      const children =
        role === 'OWNER' || role === 'PARENT'
          ? (user.membership?.family.members ?? [])
              .filter((m) => m.role === 'CHILD')
              .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
              .map((m) => m.user)
          : [];
      return [user, ...children];
    };
    const profiles = new Map(recipients.flatMap(profilesOf).map((p) => [p.id, p]));
    const today = new Map(
      [...profiles.values()].map((p) => [p.id, todayInTimeZone(p.timezone, instant)]),
    );

    const habits = await this.prisma.habit.findMany({
      where: { status: 'ACTIVE', assignees: { some: { userId: { in: [...profiles.keys()] } } } },
      include: { assignees: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    const pairs = habits.flatMap((h) =>
      h.assignees
        .filter((a) => profiles.has(a.userId))
        .map((a) => ({ habitId: h.id, userId: a.userId })),
    );
    const logs = await this.logsFor(pairs, [...today.values()]);

    /** Titles still to do today, or null when the person had nothing due. */
    const pendingFor = (profileId: string): string[] | null => {
      const date = today.get(profileId)!;
      const theirs = habits.filter((h) => h.assignees.some((a) => a.userId === profileId));
      const rules = theirs.map((h) => ({
        h,
        rule: toHabitRule(h),
        logs: logs.of(h.id, profileId),
      }));
      const counted = rules.filter(({ rule, logs: l }) => countsTowardDay(rule, l, date));
      if (!counted.length) return null;
      return counted
        .filter(({ rule, logs: l }) => isPendingOn(rule, l, date))
        .map(({ h }) => h.title);
    };

    const planned: PlannedNotification[] = [];
    for (const user of recipients) {
      const date = now.get(user.timezone)!.date;
      const lines: string[] = [];
      let remaining = 0;
      const people = profilesOf(user);
      for (const person of people) {
        const pending = pendingFor(person.id);
        if (pending === null) continue;
        remaining += pending.length;
        const who = person.id === user.id ? (people.length > 1 ? 'Tu' : null) : person.name;
        const what = pending.length ? listTitles(pending) : 'gata tot';
        lines.push(who ? `${who}: ${what}` : what);
      }
      if (!remaining) continue;
      planned.push({
        key: `s-${user.id}-${date}`,
        userId: user.id,
        payload: {
          title: 'Ce a mai rămas azi',
          body: lines.join('\n'),
          url: '/today',
          tag: `summary-${date}`,
        },
        ttlSeconds: 2 * 60 * 60,
      });
    }
    return planned;
  }

  /** Check-ins for the given habit/person pairs, from the Monday before the earliest date. */
  private async logsFor(pairs: { habitId: string; userId: string }[], dates: LocalDate[]) {
    const byKey = new Map<string, Map<LocalDate, LogStatus>>();
    const sorted = [...dates].sort();
    if (pairs.length && sorted.length) {
      const rows = await this.prisma.habitLog.findMany({
        where: {
          habitId: { in: [...new Set(pairs.map((p) => p.habitId))] },
          userId: { in: [...new Set(pairs.map((p) => p.userId))] },
          date: { gte: dbDate(startOfIsoWeek(sorted[0]!)), lte: dbDate(sorted.at(-1)!) },
        },
      });
      for (const row of rows) {
        const key = `${row.habitId}|${row.userId}`;
        const map = byKey.get(key) ?? new Map<LocalDate, LogStatus>();
        map.set(fromDbDate(row.date), row.status);
        byKey.set(key, map);
      }
    }
    const empty = new Map<LocalDate, LogStatus>();
    return { of: (habitId: string, userId: string) => byKey.get(`${habitId}|${userId}`) ?? empty };
  }
}
