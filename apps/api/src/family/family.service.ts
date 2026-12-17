import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { createChildSchema, MeDto, updateChildSchema } from '@weekly-habits/shared';
import { PROFILE_COLORS } from '@weekly-habits/shared';
import type { z } from 'zod';
import { hashSecret } from '../auth/password.js';
import { MeService } from '../me/me.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccessService } from './access.service.js';
import { generateFamilyCode } from './family-code.js';
import { messagesFor } from '../i18n/messages.js';

@Injectable()
export class FamilyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly me: MeService,
  ) {}

  /** Turns a personal account into a family account. */
  async create(actorId: string, name: string | undefined): Promise<MeDto> {
    if (await this.access.membershipOf(actorId)) throw new ConflictException('ALREADY_IN_FAMILY');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: actorId } });
    await this.prisma.family.create({
      data: {
        name: name ?? messagesFor(user.locale).familyName(user.name),
        code: generateFamilyCode(),
        members: { create: { userId: actorId, role: 'OWNER' } },
      },
    });
    return this.me.getMe(actorId);
  }

  async rename(actorId: string, name: string): Promise<MeDto> {
    const familyId = await this.access.requireParentFamily(actorId);
    await this.prisma.family.update({ where: { id: familyId }, data: { name } });
    return this.me.getMe(actorId);
  }

  async regenerateCode(actorId: string): Promise<MeDto> {
    const familyId = await this.access.requireParentFamily(actorId);
    await this.prisma.family.update({
      where: { id: familyId },
      data: { code: generateFamilyCode() },
    });
    return this.me.getMe(actorId);
  }

  async addChild(actorId: string, input: z.output<typeof createChildSchema>): Promise<MeDto> {
    const familyId = await this.access.requireParentFamily(actorId);
    const childCount = await this.prisma.familyMember.count({ where: { familyId, role: 'CHILD' } });
    const parent = await this.prisma.user.findUniqueOrThrow({ where: { id: actorId } });
    await this.prisma.user.create({
      data: {
        kind: 'CHILD',
        name: input.name,
        birthYear: input.birthYear ?? null,
        avatar: input.avatar ?? null,
        accentColor: input.accentColor ?? PROFILE_COLORS[childCount % PROFILE_COLORS.length]!,
        pinHash: await hashSecret(input.pin),
        timezone: parent.timezone,
        locale: parent.locale,
        membership: { create: { familyId, role: 'CHILD' } },
      },
    });
    return this.me.getMe(actorId);
  }

  async updateChild(
    actorId: string,
    childId: string,
    input: z.output<typeof updateChildSchema>,
  ): Promise<MeDto> {
    await this.requireChildOf(actorId, childId);
    const { pin, ...rest } = input;
    await this.prisma.user.update({
      where: { id: childId },
      data: {
        ...rest,
        // A new PIN also lifts a lock from too many wrong tries.
        ...(pin
          ? { pinHash: await hashSecret(pin), failedPinAttempts: 0, pinLockedUntil: null }
          : {}),
      },
    });
    if (pin)
      await this.prisma.refreshToken.updateMany({
        where: { userId: childId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    return this.me.getMe(actorId);
  }

  async removeChild(actorId: string, childId: string): Promise<MeDto> {
    await this.requireChildOf(actorId, childId);
    await this.prisma.user.delete({ where: { id: childId } });
    return this.me.getMe(actorId);
  }

  private async requireChildOf(actorId: string, childId: string): Promise<void> {
    const familyId = await this.access.requireParentFamily(actorId);
    const child = await this.prisma.familyMember.findUnique({ where: { userId: childId } });
    if (!child || child.familyId !== familyId || child.role !== 'CHILD') {
      throw new NotFoundException('CHILD_NOT_FOUND');
    }
  }
}
