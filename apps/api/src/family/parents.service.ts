import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MAX_PARENTS,
  type FamilyInviteDto,
  type FamilyInvitePreviewDto,
  type MeDto,
} from '@weekly-habits/shared';
import { sha256 } from '../auth/tokens.service.js';
import type { AuthUser } from '../common/auth-user.js';
import type { Env } from '../config/env.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MeService } from '../me/me.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccessService } from './access.service.js';
import { handOverFamily, splitSharedHabits } from './hand-over.js';

/** How long a link works. The web app says "3 days". */
export const INVITE_TTL_DAYS = 3;

const PARENT_ROLES = { in: ['OWNER' as const, 'PARENT' as const] };

/** A family's second parent: inviting them with a link, joining, and leaving. */
@Injectable()
export class ParentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly me: MeService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Makes the family's link; an earlier one stops working. The parent shares it themselves. */
  async invite(actorId: string): Promise<FamilyInviteDto> {
    const familyId = await this.access.requireParentFamily(actorId);
    await this.requireRoom(this.prisma, familyId);

    const token = randomBytes(32).toString('base64url');
    const data = {
      createdById: actorId,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60_000),
    };
    await this.prisma.familyInvite.upsert({
      where: { familyId },
      create: { familyId, ...data },
      update: data,
    });
    // In the fragment, which browsers do not send: the token stays out of the proxies' logs,
    // and chat apps that preview the link do not get it.
    const url = new URL('/join', this.config.get('WEB_ORIGIN', { infer: true }));
    url.hash = `token=${token}`;
    return { url: url.href, expiresAt: data.expiresAt.toISOString() };
  }

  /** Who invites and where, for someone who may not have an account yet. */
  async preview(token: string): Promise<FamilyInvitePreviewDto> {
    const invite = await this.findInvite(token);
    return {
      familyId: invite.familyId,
      familyName: invite.family.name,
      invitedBy: invite.createdBy.name,
    };
  }

  /** Accepts an invitation. A family of one's own is given up, if it has nobody else in it. */
  async join(actor: AuthUser, token: string): Promise<MeDto> {
    if (actor.kind !== 'ADULT') throw new ForbiddenException('PARENT_ONLY');
    const invite = await this.findInvite(token);

    await this.prisma.$transaction(async (tx) => {
      const current = await tx.familyMember.findUnique({
        where: { userId: actor.id },
        include: { family: { include: { _count: { select: { members: true } } } } },
      });
      if (current) {
        if (current.familyId === invite.familyId || current.family._count.members > 1)
          throw new ConflictException('ALREADY_IN_FAMILY');
        await tx.family.delete({ where: { id: current.familyId } });
      }
      // Of two people with the same link, only the one who deletes it goes on.
      const { count } = await tx.familyInvite.deleteMany({
        where: { tokenHash: invite.tokenHash },
      });
      if (count === 0) throw new BadRequestException('INVITE_INVALID');
      await this.requireRoom(tx, invite.familyId);
      await tx.familyMember.create({
        data: { familyId: invite.familyId, userId: actor.id, role: 'PARENT' },
      });
    });
    return this.me.getMe(actor.id);
  }

  /**
   * A parent leaves, or the owner removes the other parent. The children and their habits stay
   * with the parent who remains; the one who goes keeps their account and their own habits.
   */
  async remove(actorId: string, parentId: string): Promise<MeDto> {
    const familyId = await this.access.requireParentFamily(actorId);
    if (parentId !== actorId) {
      const actor = await this.access.membershipOf(actorId);
      if (actor?.role !== 'OWNER') throw new ForbiddenException('OWNER_ONLY');
    }
    await this.prisma.$transaction(async (tx) => {
      const parent = await tx.familyMember.findFirst({
        where: { userId: parentId, familyId, role: PARENT_ROLES },
      });
      if (!parent) throw new NotFoundException('PARENT_NOT_FOUND');
      if (!(await handOverFamily(tx, familyId, parentId)))
        throw new ConflictException('LAST_PARENT');
      await splitSharedHabits(tx, parentId);
      await tx.familyInvite.deleteMany({ where: { familyId } });
      await tx.familyMember.delete({ where: { userId: parentId } });
    });
    return this.me.getMe(actorId);
  }

  private async findInvite(token: string) {
    const invite = await this.prisma.familyInvite.findUnique({
      where: { tokenHash: sha256(token) },
      include: { family: { select: { name: true } }, createdBy: { select: { name: true } } },
    });
    if (!invite || invite.expiresAt <= new Date()) throw new BadRequestException('INVITE_INVALID');
    return invite;
  }

  private async requireRoom(db: Prisma.TransactionClient, familyId: string): Promise<void> {
    const parents = await db.familyMember.count({ where: { familyId, role: PARENT_ROLES } });
    if (parents >= MAX_PARENTS) throw new ConflictException('FAMILY_FULL');
  }
}
