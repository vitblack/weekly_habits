import { Injectable } from '@nestjs/common';
import {
  addDays,
  addScores,
  currentStreak,
  startOfIsoWeek,
  todayInTimeZone,
  weekScore,
  ZERO_SCORE,
  type LocalDate,
  type LogStatus,
  type StatsDto,
  type StatsQuery,
} from '@weekly-habits/shared';
import type { AuthUser } from '../common/auth-user.js';
import { AccessService } from '../family/access.service.js';
import { dbDate, fromDbDate } from '../prisma/local-date.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toHabitRule } from './habit.mapper.js';

/** Streaks look back further than the chart. */
const STREAK_LOOKBACK_DAYS = 366;
const RECENT_WEEKS = 4;

@Injectable()
export class StatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  async stats(actor: AuthUser, query: StatsQuery): Promise<StatsDto> {
    await this.access.assertCanManage(actor.id, query.profileId);
    const profile = await this.prisma.user.findUniqueOrThrow({
      where: { id: query.profileId },
      select: { timezone: true },
    });
    const today = todayInTimeZone(profile.timezone);
    const thisMonday = startOfIsoWeek(today);
    const mondays = Array.from({ length: query.weeks }, (_, i) =>
      addDays(thisMonday, -7 * (query.weeks - 1 - i)),
    );
    const from = mondays[0]!;
    const since = addDays(today, -STREAK_LOOKBACK_DAYS);

    const assigned = { assignees: { some: { userId: query.profileId } } };
    const [habits, logs, established, totalDone] = await Promise.all([
      this.prisma.habit.findMany({
        where: {
          ...assigned,
          startDate: { lte: dbDate(today) },
          OR: [{ endedOn: null }, { endedOn: { gt: dbDate(from) } }],
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.habitLog.findMany({
        where: { userId: query.profileId, date: { gte: dbDate(since < from ? since : from) } },
      }),
      this.prisma.habit.findMany({
        where: { ...assigned, status: 'ESTABLISHED' },
        orderBy: { endedOn: 'desc' },
      }),
      this.prisma.habitLog.count({ where: { userId: query.profileId, status: 'DONE' } }),
    ]);

    const byHabit = new Map<string, Map<LocalDate, LogStatus>>();
    for (const log of logs) {
      const map = byHabit.get(log.habitId) ?? new Map<LocalDate, LogStatus>();
      map.set(fromDbDate(log.date), log.status);
      byHabit.set(log.habitId, map);
    }
    const scored = habits.map((habit) => ({
      habit,
      rule: toHabitRule(habit),
      logs: byHabit.get(habit.id) ?? new Map<LocalDate, LogStatus>(),
    }));

    const weeks = mondays.map((monday) => ({
      monday,
      ...scored
        .map(({ rule, logs: l }) => weekScore(rule, l, monday, today))
        .reduce(addScores, ZERO_SCORE),
    }));

    const recent = mondays.slice(-RECENT_WEEKS);
    const perHabit = scored
      .filter(({ habit }) => habit.status === 'ACTIVE' && habit.kind !== 'MONTHLY_GOAL')
      .map(({ habit, rule, logs: l }) => ({
        id: habit.id,
        title: habit.title,
        icon: habit.icon,
        kind: habit.kind,
        ...recent.map((m) => weekScore(rule, l, m, today)).reduce(addScores, ZERO_SCORE),
        streak: currentStreak(rule, l, today),
      }))
      .filter((h) => h.total > 0);

    return {
      profileId: query.profileId,
      today,
      weeks,
      habits: perHabit,
      established: established
        .filter((h) => h.endedOn)
        .map((h) => ({
          id: h.id,
          title: h.title,
          icon: h.icon,
          startDate: fromDbDate(h.startDate),
          endedOn: fromDbDate(h.endedOn!),
        })),
      totalDone,
    };
  }
}
