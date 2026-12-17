import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth-user.js';
import { verifySecret } from '../auth/password.js';
import { habitInclude, toHabitDto } from '../habits/habit.mapper.js';
import { fromDbDate } from '../prisma/local-date.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNotificationSettings } from './me.mapper.js';

/** GDPR: a copy of everything stored about an account, and deleting it. */
@Injectable()
export class PrivacyService {
  constructor(private readonly prisma: PrismaService) {}

  /** The adult's data and, for a parent, their children's: the parent is their guardian. */
  async export(actor: AuthUser) {
    this.requireAdult(actor);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.id },
      include: {
        membership: { include: { family: { include: { members: { include: { user: true } } } } } },
        pushSubscriptions: true,
      },
    });
    const family = user.membership?.family ?? null;
    const isParent = user.membership?.role === 'OWNER' || user.membership?.role === 'PARENT';
    const children = isParent
      ? (family?.members ?? []).filter((m) => m.role === 'CHILD').map((m) => m.user)
      : [];
    const profiles = [user, ...children];
    const ids = profiles.map((p) => p.id);

    const habits = await this.prisma.habit.findMany({
      where: { assignees: { some: { userId: { in: ids } } } },
      include: habitInclude,
      orderBy: { createdAt: 'asc' },
    });
    const logs = await this.prisma.habitLog.findMany({
      where: { userId: { in: ids } },
      orderBy: [{ date: 'asc' }, { loggedAt: 'asc' }],
    });

    return {
      format: 'deprinderi-export/1',
      exportedAt: new Date().toISOString(),
      account: {
        id: user.id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        locale: user.locale,
        accentColor: user.accentColor,
        createdAt: user.createdAt.toISOString(),
        notifications: toNotificationSettings(user),
      },
      family: family && {
        name: family.name,
        code: family.code,
        createdAt: family.createdAt.toISOString(),
        members: family.members.map((m) => ({
          id: m.user.id,
          name: m.user.name,
          role: m.role,
          birthYear: m.user.birthYear,
          joinedAt: m.createdAt.toISOString(),
        })),
      },
      profiles: profiles.map((p) => ({
        id: p.id,
        kind: p.kind,
        name: p.name,
        birthYear: p.birthYear,
        accentColor: p.accentColor,
        timezone: p.timezone,
        createdAt: p.createdAt.toISOString(),
      })),
      habits: habits.map(toHabitDto),
      checkIns: logs.map((l) => ({
        habitId: l.habitId,
        userId: l.userId,
        date: fromDbDate(l.date),
        status: l.status,
        loggedById: l.loggedById,
        loggedAt: l.loggedAt.toISOString(),
      })),
      devices: user.pushSubscriptions.map((d) => ({
        platform: d.platform,
        userAgent: d.userAgent,
        createdAt: d.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Deletes the account. A family's last parent takes the family with them: the children's
   * profiles and history go too. If another parent remains, they take over the family and
   * the habits and check-ins this parent created.
   */
  async deleteAccount(actor: AuthUser, password: string): Promise<void> {
    this.requireAdult(actor);
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.id },
      include: { membership: { include: { family: { include: { members: true } } } } },
    });
    if (!user.passwordHash || !(await verifySecret(password, user.passwordHash)))
      throw new BadRequestException('WRONG_PASSWORD');

    await this.prisma.$transaction(async (tx) => {
      const family = user.membership?.family;
      if (family) {
        const otherParents = family.members
          .filter((m) => m.userId !== user.id && (m.role === 'OWNER' || m.role === 'PARENT'))
          .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        const heir = otherParents[0];
        if (heir) {
          if (user.membership?.role === 'OWNER' && heir.role !== 'OWNER') {
            await tx.familyMember.update({
              where: { familyId_userId: { familyId: family.id, userId: heir.userId } },
              data: { role: 'OWNER' },
            });
          }
          await tx.habit.updateMany({
            where: { createdById: user.id, assignees: { some: { userId: { not: user.id } } } },
            data: { createdById: heir.userId },
          });
          await tx.habitLog.updateMany({
            where: { loggedById: user.id, userId: { not: user.id } },
            data: { loggedById: heir.userId },
          });
        } else {
          const children = family.members.filter((m) => m.role === 'CHILD').map((m) => m.userId);
          await tx.user.deleteMany({ where: { id: { in: children } } });
          await tx.family.delete({ where: { id: family.id } });
        }
      }
      // Cascades remove sessions, devices, assignments, check-ins and own habits.
      await tx.user.delete({ where: { id: user.id } });
    });
  }

  private requireAdult(actor: AuthUser) {
    if (actor.kind !== 'ADULT') throw new ForbiddenException('PARENT_ONLY');
  }
}
