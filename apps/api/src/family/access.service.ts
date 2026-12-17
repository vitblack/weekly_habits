import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Who may act for whom. Everyone manages their own profile; a family's OWNER and
 * PARENTs also manage its children. Parents do not manage each other.
 */
@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async membershipOf(userId: string) {
    return this.prisma.familyMember.findUnique({ where: { userId } });
  }

  async isParent(userId: string): Promise<boolean> {
    const membership = await this.membershipOf(userId);
    return membership?.role === 'OWNER' || membership?.role === 'PARENT';
  }

  async manageableProfileIds(userId: string): Promise<string[]> {
    const membership = await this.membershipOf(userId);
    if (!membership || membership.role === 'CHILD') return [userId];
    const children = await this.prisma.familyMember.findMany({
      where: { familyId: membership.familyId, role: 'CHILD' },
      select: { userId: true },
    });
    return [userId, ...children.map((c) => c.userId)];
  }

  async assertCanManage(actorId: string, profileIds: string | string[]): Promise<void> {
    const ids = Array.isArray(profileIds) ? profileIds : [profileIds];
    const allowed = new Set(await this.manageableProfileIds(actorId));
    if (!ids.every((id) => allowed.has(id))) throw new ForbiddenException('PROFILE_FORBIDDEN');
  }

  /** The family where `actorId` is a parent; throws otherwise. */
  async requireParentFamily(actorId: string): Promise<string> {
    const membership = await this.membershipOf(actorId);
    if (!membership || membership.role === 'CHILD') throw new ForbiddenException('PARENT_ONLY');
    return membership.familyId;
  }
}
