import { Injectable, NotFoundException } from '@nestjs/common';
import type { MeDto, UpdateNotificationSettings, UpdateProfileInput } from '@weekly-habits/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { toMeDto } from './me.mapper.js';

@Injectable()
export class MeService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<MeDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        membership: { include: { family: { include: { members: { include: { user: true } } } } } },
      },
    });
    if (!user) throw new NotFoundException('USER_NOT_FOUND');
    return toMeDto(user, user.membership?.family ?? null);
  }

  async update(userId: string, input: UpdateProfileInput): Promise<MeDto> {
    await this.prisma.user.update({ where: { id: userId }, data: input });
    return this.getMe(userId);
  }

  async updateNotifications(userId: string, input: UpdateNotificationSettings): Promise<MeDto> {
    const { quietHours, ...rest } = input;
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...rest,
        ...(quietHours !== undefined
          ? { quietStart: quietHours?.start ?? null, quietEnd: quietHours?.end ?? null }
          : {}),
      },
    });
    return this.getMe(userId);
  }
}
