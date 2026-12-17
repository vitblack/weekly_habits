import { Injectable } from '@nestjs/common';
import type { PushPayload, PushSubscriptionInput } from '@weekly-habits/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { PushSender } from './push-sender.js';

@Injectable()
export class PushService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sender: PushSender,
  ) {}

  get publicKey(): string | null {
    return this.sender.publicKey;
  }

  /** Saves this device for the user. A device that switches account moves to the new user. */
  async subscribe(userId: string, input: PushSubscriptionInput, userAgent?: string) {
    const data = {
      userId,
      platform: 'WEB' as const,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: userAgent?.slice(0, 300) ?? null,
    };
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      create: { endpoint: input.endpoint, ...data },
      update: data,
    });
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async localeOf(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { locale: true },
    });
    return user?.locale ?? 'ro';
  }

  async deviceCount(userId: string): Promise<number> {
    return this.prisma.pushSubscription.count({ where: { userId } });
  }

  /**
   * Sends to every device of the user and forgets devices that unsubscribed.
   * Returns how many devices it reached.
   */
  async sendToUser(userId: string, payload: PushPayload, ttlSeconds = 60 * 60): Promise<number> {
    const devices = await this.prisma.pushSubscription.findMany({ where: { userId } });
    const results = await Promise.all(
      devices.map(async (device) => ({
        id: device.id,
        result: await this.sender.send(device, payload, ttlSeconds),
      })),
    );
    const gone = results.filter((r) => r.result === 'gone').map((r) => r.id);
    if (gone.length) await this.prisma.pushSubscription.deleteMany({ where: { id: { in: gone } } });
    return results.filter((r) => r.result === 'sent').length;
  }
}
