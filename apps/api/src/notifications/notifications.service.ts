import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../common/auth-user.js';
import { HabitsService } from '../habits/habits.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActionTokens } from './action-token.js';
import { NotificationPlanner, type PlannedNotification } from './planner.js';
import { PushService } from './push.service.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly planner: NotificationPlanner,
    private readonly push: PushService,
    private readonly actions: ActionTokens,
    private readonly habits: HabitsService,
    private readonly prisma: PrismaService,
  ) {}

  plan(instant: Date): Promise<PlannedNotification[]> {
    return this.planner.plan(instant);
  }

  deliver(notification: PlannedNotification): Promise<number> {
    return this.push.sendToUser(notification.userId, notification.payload, notification.ttlSeconds);
  }

  /** The "Făcut" button on a reminder. */
  async checkInFromNotification(token: string): Promise<void> {
    const action = await this.actions.verify(token);
    const user = await this.prisma.user.findUnique({
      where: { id: action.userId },
      select: { id: true, kind: true },
    });
    if (!user) return;
    const actor: AuthUser = { id: user.id, kind: user.kind };
    await this.habits.checkIn(actor, action.habitId, {
      userId: user.id,
      date: action.date,
      status: 'DONE',
    });
  }
}
