import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  ChangePasswordInput,
  childLoginSchema,
  loginSchema,
  registerSchema,
} from '@weekly-habits/shared';
import type { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { generateFamilyCode } from '../family/family-code.js';
import { messagesFor } from '../i18n/messages.js';
import { MeService } from '../me/me.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashSecret, verifySecret } from './password.js';
import { TokensService } from './tokens.service.js';
import type { AuthUser } from '../common/auth-user.js';

export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  me: Awaited<ReturnType<MeService['getMe']>>;
}

// Hash of a random string: lets a login for an unknown email take as long as a real one.
const DUMMY_HASH = hashSecret('timing-equaliser');

/** Wrong PINs before a child profile locks, and for how long. */
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly meService: MeService,
  ) {}

  async register(input: z.output<typeof registerSchema>): Promise<Session> {
    const passwordHash = await hashSecret(input.password);
    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            kind: 'ADULT',
            name: input.name,
            email: input.email,
            passwordHash,
            timezone: input.timezone,
            locale: input.locale,
          },
        });
        if (input.accountType === 'FAMILY') {
          await tx.family.create({
            data: {
              name: messagesFor(input.locale).familyName(input.name),
              code: generateFamilyCode(),
              members: { create: { userId: created.id, role: 'OWNER' } },
            },
          });
        }
        return created;
      });
      return this.startSession(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('EMAIL_TAKEN');
      }
      throw error;
    }
  }

  async login(input: z.output<typeof loginSchema>): Promise<Session> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const valid = await verifySecret(input.password, user?.passwordHash ?? (await DUMMY_HASH));
    if (!user || !user.passwordHash || !valid)
      throw new UnauthorizedException('INVALID_CREDENTIALS');
    return this.startSession(user);
  }

  /** The children a family code unlocks, for the "who are you?" screen. */
  async childProfiles(familyCode: string) {
    const family = await this.prisma.family.findUnique({
      where: { code: familyCode },
      include: {
        members: {
          where: { role: 'CHILD' },
          include: { user: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!family) throw new UnauthorizedException('FAMILY_CODE_INVALID');
    return {
      familyName: family.name,
      children: family.members.map(({ user }) => ({
        id: user.id,
        name: user.name,
        avatar: user.avatar,
        accentColor: user.accentColor,
      })),
    };
  }

  async childLogin(input: z.output<typeof childLoginSchema>): Promise<Session> {
    const member = await this.prisma.familyMember.findUnique({
      where: { userId: input.childId },
      include: { family: true, user: true },
    });
    const known =
      member && member.role === 'CHILD' && member.family.code === input.familyCode ? member : null;
    if (known?.user.pinLockedUntil && known.user.pinLockedUntil > new Date()) {
      throw new ForbiddenException('PIN_LOCKED');
    }
    const valid = await verifySecret(input.pin, known?.user.pinHash ?? (await DUMMY_HASH));
    if (!known || !valid) {
      if (known) await this.recordWrongPin(known.user.id);
      throw new UnauthorizedException('INVALID_PIN');
    }
    if (known.user.failedPinAttempts || known.user.pinLockedUntil) {
      await this.prisma.user.update({
        where: { id: known.user.id },
        data: { failedPinAttempts: 0, pinLockedUntil: null },
      });
    }
    return this.startSession(known.user);
  }

  /** Counts a wrong PIN atomically; at the limit, locks the profile and says so. */
  private async recordWrongPin(userId: string) {
    const { failedPinAttempts } = await this.prisma.user.update({
      where: { id: userId },
      data: { failedPinAttempts: { increment: 1 } },
      select: { failedPinAttempts: true },
    });
    if (failedPinAttempts < PIN_MAX_ATTEMPTS) return;
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        failedPinAttempts: 0,
        pinLockedUntil: new Date(Date.now() + PIN_LOCK_MINUTES * 60_000),
      },
    });
    throw new ForbiddenException('PIN_LOCKED');
  }

  async refresh(refreshToken: string): Promise<Session> {
    const rotated = await this.tokens.rotateRefresh(refreshToken);
    return {
      accessToken: await this.tokens.signAccess(rotated.user),
      refreshToken: rotated.token,
      refreshExpiresAt: rotated.expiresAt,
      me: await this.meService.getMe(rotated.user.id),
    };
  }

  /** Signs out every other device: all refresh tokens are revoked and a new session starts. */
  async changePassword(actor: AuthUser, input: ChangePasswordInput): Promise<Session> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (!user.passwordHash) throw new BadRequestException('NO_PASSWORD');
    // 400, not 401: a wrong current password must not look like an expired session.
    if (!(await verifySecret(input.currentPassword, user.passwordHash)))
      throw new BadRequestException('WRONG_PASSWORD');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashSecret(input.newPassword),
        // Reset links sent before this change must not undo it.
        passwordResets: { deleteMany: {} },
      },
    });
    await this.tokens.revokeAllFor(user.id);
    return this.startSession(user);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revokeRefresh(refreshToken);
  }

  async startSession(user: AuthUser): Promise<Session> {
    const refresh = await this.tokens.issueRefresh(user.id);
    return {
      accessToken: await this.tokens.signAccess(user),
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
      me: await this.meService.getMe(user.id),
    };
  }
}
