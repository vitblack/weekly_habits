import { toUtcDate, type LocalDate } from '@weekly-habits/shared';
import type { PrismaClient } from '../generated/prisma/client.js';

const DAY_MS = 86_400_000;

/** How many weeks after sign-up `weeks` follows a family. */
const WEEKS = 4;

export interface UsageFigures {
  since: LocalDate | null;
  families: {
    total: number;
    withChildren: number;
    withBothParents: number;
    withNotifications: number;
    activeLast7Days: number;
  };
  /**
   * By week since the family signed up: `reached` families have been here that long, and
   * `active` of them checked something in during that week.
   */
  weeks: { week: number; reached: number; active: number }[];
  children: { total: number; signedIn: number; activeLast7Days: number };
  personalAccounts: number;
}

/**
 * How the app is used, for `bin/ops stats`. Only totals leave the database, never a name, an
 * email or a habit. Deleted accounts leave no trace, so they are missing from every figure.
 */
export async function usageFigures(
  prisma: PrismaClient,
  since: LocalDate | null = null,
): Promise<UsageFigures> {
  const from = toUtcDate(since ?? '1970-01-01');
  const family = { createdAt: { gte: from } };
  const child = { kind: 'CHILD', membership: { family } } as const;
  const recently = { loggedAt: { gte: new Date(Date.now() - 7 * DAY_MS) } };

  const [
    total,
    withChildren,
    withBothParents,
    withNotifications,
    activeFamilies,
    weeks,
    children,
    signedIn,
    activeChildren,
    personalAccounts,
  ] = await Promise.all([
    prisma.family.count({ where: family }),
    prisma.family.count({ where: { ...family, members: { some: { role: 'CHILD' } } } }),
    prisma.family.count({ where: { ...family, members: { some: { role: 'PARENT' } } } }),
    prisma.family.count({
      where: { ...family, members: { some: { user: { pushSubscriptions: { some: {} } } } } },
    }),
    prisma.family.count({
      where: { ...family, members: { some: { user: { logs: { some: recently } } } } },
    }),
    // When it was checked in, not for which day: filling in last week still counts as using
    // the app now. The columns hold UTC without a time zone.
    prisma.$queryRaw<UsageFigures['weeks']>`
      SELECT w.week,
             count(f.id)::int AS reached,
             (count(f.id) FILTER (WHERE EXISTS (
               SELECT 1
               FROM "HabitLog" l
               JOIN "FamilyMember" m ON m."userId" = l."userId"
               WHERE m."familyId" = f.id
                 AND l."loggedAt" >= f."createdAt" + (w.week - 1) * interval '7 days'
                 AND l."loggedAt" < f."createdAt" + w.week * interval '7 days'
             )))::int AS active
      FROM generate_series(1, ${WEEKS}::int) AS w(week)
      LEFT JOIN "Family" f
        ON f."createdAt" >= ${from.toISOString().slice(0, 10)}::timestamp
       AND f."createdAt" + w.week * interval '7 days' <= now() AT TIME ZONE 'UTC'
      GROUP BY w.week
      ORDER BY w.week`,
    prisma.user.count({ where: child }),
    // Every sign-in leaves a refresh token, which stays after it expires or is revoked.
    prisma.user.count({ where: { ...child, refreshTokens: { some: {} } } }),
    prisma.user.count({ where: { ...child, logsAuthored: { some: recently } } }),
    prisma.user.count({
      where: { kind: 'ADULT', membership: { is: null }, createdAt: { gte: from } },
    }),
  ]);

  return {
    since,
    families: {
      total,
      withChildren,
      withBothParents,
      withNotifications,
      activeLast7Days: activeFamilies,
    },
    weeks,
    children: { total: children, signedIn, activeLast7Days: activeChildren },
    personalAccounts,
  };
}

/** The figures as a table for the terminal. */
export function formatUsage({
  since,
  families,
  weeks,
  children,
  personalAccounts,
}: UsageFigures): string {
  const row = (label: string, value: number | string) => `${label.padEnd(46)}${value}`;
  return [
    row(since ? `Families that signed up since ${since}` : 'Families', families.total),
    row('  with a child', families.withChildren),
    row('  with both parents', families.withBothParents),
    row('  with notifications on a device', families.withNotifications),
    row('  checked something, last 7 days', families.activeLast7Days),
    '',
    'Families that checked something, by week since they signed up',
    ...weeks.map(({ week, reached, active }) =>
      row(`  week ${week}`, reached ? `${active} of ${reached}` : 'too early'),
    ),
    '',
    row('Children', children.total),
    row('  signed in with their PIN', children.signedIn),
    row('  checked something themselves, last 7 days', children.activeLast7Days),
    '',
    row('Personal accounts', personalAccounts),
  ].join('\n');
}
