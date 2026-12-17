import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  isLoggableOn,
  todayInTimeZone,
  weekdaysToMask,
  type CreateHabit,
  type HabitDto,
  type HabitLogDto,
  type HabitStatus,
  type LocalDate,
  type LogStatus,
  type TrackerDto,
  type TrackerQuery,
  type updateHabitSchema,
} from '@weekly-habits/shared';
import type { z } from 'zod';
import type { AuthUser } from '../common/auth-user.js';
import { AccessService } from '../family/access.service.js';
import { dbDate } from '../prisma/local-date.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { habitInclude, toHabitDto, toHabitRule, toLogDto } from './habit.mapper.js';

type UpdateHabit = z.output<typeof updateHabitSchema>;

@Injectable()
export class HabitsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
  ) {}

  /** Habits followed by any profile the caller manages. */
  async list(actor: AuthUser, profileIds?: string[]): Promise<HabitDto[]> {
    const ids = await this.visibleProfiles(actor, profileIds);
    const habits = await this.prisma.habit.findMany({
      where: { assignees: { some: { userId: { in: ids } } } },
      include: habitInclude,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return habits.map(toHabitDto);
  }

  async get(actor: AuthUser, habitId: string): Promise<HabitDto> {
    return toHabitDto(await this.findVisible(actor, habitId));
  }

  async create(actor: AuthUser, input: CreateHabit): Promise<HabitDto> {
    this.requireAdult(actor);
    await this.access.assertCanManage(actor.id, input.assigneeIds);
    const habit = await this.prisma.habit.create({
      data: {
        createdById: actor.id,
        title: input.title,
        description: input.description ?? null,
        icon: input.icon ?? null,
        color: input.color ?? null,
        kind: input.kind,
        weekdaysMask: input.kind === 'WEEKDAYS' ? weekdaysToMask(input.weekdays ?? []) : 0,
        timesPerWeek: input.kind === 'TIMES_PER_WEEK' ? (input.timesPerWeek ?? null) : null,
        optional: input.optional,
        startDate: dbDate(input.startDate),
        endDate: input.endDate ? dbDate(input.endDate) : null,
        assignees: { create: [...new Set(input.assigneeIds)].map((userId) => ({ userId })) },
        reminders: { create: [...new Set(input.reminderTimes)].map((time) => ({ time })) },
      },
      include: habitInclude,
    });
    return toHabitDto(habit);
  }

  async update(actor: AuthUser, habitId: string, input: UpdateHabit): Promise<HabitDto> {
    const habit = await this.findEditable(actor, habitId);
    if (input.assigneeIds) await this.access.assertCanManage(actor.id, input.assigneeIds);

    const kind = input.kind ?? habit.kind;
    const startDate = input.startDate ?? undefined;
    const endDate = input.endDate === undefined ? undefined : input.endDate;
    const effectiveStart = startDate ?? habit.startDate.toISOString().slice(0, 10);
    const effectiveEnd =
      endDate === undefined ? habit.endDate?.toISOString().slice(0, 10) : endDate;
    if (effectiveEnd && effectiveEnd < effectiveStart) {
      throw new BadRequestException(['endDate: Data de sfârșit este înaintea datei de început']);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.assigneeIds) {
        await tx.habitAssignee.deleteMany({ where: { habitId } });
        await tx.habitAssignee.createMany({
          data: [...new Set(input.assigneeIds)].map((userId) => ({ habitId, userId })),
        });
      }
      if (input.reminderTimes) {
        await tx.habitReminder.deleteMany({ where: { habitId } });
        await tx.habitReminder.createMany({
          data: [...new Set(input.reminderTimes)].map((time) => ({ habitId, time })),
        });
      }
      return tx.habit.update({
        where: { id: habitId },
        data: {
          title: input.title,
          description: input.description,
          icon: input.icon,
          color: input.color,
          kind,
          optional: input.optional,
          ...(input.kind || input.weekdays
            ? { weekdaysMask: kind === 'WEEKDAYS' ? weekdaysToMask(input.weekdays ?? []) : 0 }
            : {}),
          ...(input.kind || input.timesPerWeek
            ? {
                timesPerWeek:
                  kind === 'TIMES_PER_WEEK' ? (input.timesPerWeek ?? habit.timesPerWeek) : null,
              }
            : {}),
          ...(startDate ? { startDate: dbDate(startDate) } : {}),
          ...(endDate !== undefined ? { endDate: endDate ? dbDate(endDate) : null } : {}),
        },
        include: habitInclude,
      });
    });
    if (updated.kind === 'WEEKDAYS' && updated.weekdaysMask === 0) {
      throw new BadRequestException(['weekdays: Alege cel puțin o zi']);
    }
    if (updated.kind === 'TIMES_PER_WEEK' && !updated.timesPerWeek) {
      throw new BadRequestException(['timesPerWeek: Alege de câte ori pe săptămână']);
    }
    return toHabitDto(updated);
  }

  /**
   * ESTABLISHED ("formată") and ARCHIVED stop the habit from today on; past weeks
   * keep it. ACTIVE brings it back.
   */
  async setStatus(actor: AuthUser, habitId: string, status: HabitStatus): Promise<HabitDto> {
    await this.findEditable(actor, habitId);
    const today = await this.todayFor(actor.id);
    const habit = await this.prisma.habit.update({
      where: { id: habitId },
      data: { status, endedOn: status === 'ACTIVE' ? null : dbDate(today) },
      include: habitInclude,
    });
    return toHabitDto(habit);
  }

  async remove(actor: AuthUser, habitId: string): Promise<void> {
    await this.findEditable(actor, habitId);
    await this.prisma.habit.delete({ where: { id: habitId } });
  }

  async checkIn(
    actor: AuthUser,
    habitId: string,
    input: { userId: string; date: LocalDate; status: LogStatus },
  ): Promise<HabitLogDto> {
    const habit = await this.findVisible(actor, habitId);
    await this.assertCanLog(actor, habit, input.userId, input.date);
    if (input.status === 'SKIPPED' && !habit.optional)
      throw new BadRequestException('HABIT_NOT_OPTIONAL');

    const key = { habitId, userId: input.userId, date: dbDate(input.date) };
    const log = await this.prisma.habitLog.upsert({
      where: { habitId_userId_date: key },
      create: { ...key, status: input.status, loggedById: actor.id },
      update: { status: input.status, loggedById: actor.id, loggedAt: new Date() },
    });
    return toLogDto(log);
  }

  async undoCheckIn(
    actor: AuthUser,
    habitId: string,
    input: { userId: string; date: LocalDate },
  ): Promise<void> {
    const habit = await this.findVisible(actor, habitId);
    await this.access.assertCanManage(actor.id, input.userId);
    if (!habit.assignees.some((a) => a.userId === input.userId))
      throw new BadRequestException('NOT_ASSIGNED');
    await this.prisma.habitLog.deleteMany({
      where: { habitId, userId: input.userId, date: dbDate(input.date) },
    });
  }

  async tracker(actor: AuthUser, query: TrackerQuery): Promise<TrackerDto> {
    const ids = await this.visibleProfiles(actor, query.profileIds);
    const habits = await this.prisma.habit.findMany({
      where: {
        assignees: { some: { userId: { in: ids } } },
        startDate: { lte: dbDate(query.to) },
        OR: [{ endDate: null }, { endDate: { gte: dbDate(query.from) } }],
        AND: [{ OR: [{ endedOn: null }, { endedOn: { gt: dbDate(query.from) } }] }],
      },
      include: habitInclude,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    // Monthly goals are logged on the 1st, which can be before `from`.
    const monthStart = `${query.from.slice(0, 7)}-01`;
    const logs = await this.prisma.habitLog.findMany({
      where: {
        habitId: { in: habits.map((h) => h.id) },
        userId: { in: ids },
        date: { gte: dbDate(monthStart), lte: dbDate(query.to) },
      },
    });
    return { habits: habits.map(toHabitDto), logs: logs.map(toLogDto) };
  }

  private requireAdult(actor: AuthUser) {
    if (actor.kind !== 'ADULT') throw new ForbiddenException('PARENT_ONLY');
  }

  private async visibleProfiles(actor: AuthUser, requested?: string[]): Promise<string[]> {
    const manageable = await this.access.manageableProfileIds(actor.id);
    if (!requested) return manageable;
    await this.access.assertCanManage(actor.id, requested);
    return requested;
  }

  private async findVisible(actor: AuthUser, habitId: string) {
    const ids = await this.access.manageableProfileIds(actor.id);
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, assignees: { some: { userId: { in: ids } } } },
      include: habitInclude,
    });
    if (!habit) throw new NotFoundException('HABIT_NOT_FOUND');
    return habit;
  }

  /** Editing needs an adult who manages every current assignee. */
  private async findEditable(actor: AuthUser, habitId: string) {
    this.requireAdult(actor);
    const habit = await this.findVisible(actor, habitId);
    await this.access.assertCanManage(
      actor.id,
      habit.assignees.map((a) => a.userId),
    );
    return habit;
  }

  private async assertCanLog(
    actor: AuthUser,
    habit: Awaited<ReturnType<HabitsService['findVisible']>>,
    userId: string,
    date: LocalDate,
  ) {
    await this.access.assertCanManage(actor.id, userId);
    if (!habit.assignees.some((a) => a.userId === userId))
      throw new BadRequestException('NOT_ASSIGNED');
    if (!isLoggableOn(toHabitRule(habit), date)) throw new BadRequestException('NOT_SCHEDULED');
    if (date > (await this.todayFor(userId))) throw new BadRequestException('DATE_IN_FUTURE');
  }

  private async todayFor(userId: string): Promise<LocalDate> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timezone: true },
    });
    return todayInTimeZone(user.timezone);
  }
}
