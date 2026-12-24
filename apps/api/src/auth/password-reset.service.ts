import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { resetPasswordSchema } from '@weekly-habits/shared';
import type { z } from 'zod';
import type { Env } from '../config/env.js';
import { MailSender } from '../mail/mail-sender.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService, type Session } from './auth.service.js';
import { passwordResetMail } from './password-reset.mail.js';
import { hashSecret } from './password.js';
import { sha256, TokensService } from './tokens.service.js';

/** How long a link works. The email says "one hour". */
export const RESET_TTL_MINUTES = 60;
/** Links that work at the same time, so at most this many emails an hour per account. */
export const RESET_MAX_LINKS = 3;

/** A forgotten password: a link sent by email lets its owner choose a new one. */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly auth: AuthService,
    private readonly mail: MailSender,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Starts sending the link and returns at once: neither the answer nor its timing tells
   * whether the address has an account.
   */
  request(email: string): void {
    if (!this.mail.enabled) throw new ServiceUnavailableException('EMAIL_UNAVAILABLE');
    this.sendLink(email).catch((error: unknown) =>
      this.logger.error(`Password reset email failed: ${String(error)}`),
    );
  }

  private async sendLink(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, kind: true, locale: true },
    });
    if (user?.kind !== 'ADULT') return;

    const now = Date.now();
    await this.prisma.passwordResetToken.deleteMany({
      where: { userId: user.id, expiresAt: { lte: new Date(now) } },
    });
    const links = await this.prisma.passwordResetToken.count({ where: { userId: user.id } });
    if (links >= RESET_MAX_LINKS) {
      this.logger.warn(`User ${user.id} already has ${links} password reset links`);
      return;
    }

    const token = randomBytes(32).toString('base64url');
    const { id } = await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(now + RESET_TTL_MINUTES * 60_000),
      },
    });
    // In the fragment, which browsers do not send: the token stays out of the proxies' logs.
    const url = new URL('/reset-password', this.config.get('WEB_ORIGIN', { infer: true }));
    url.hash = `token=${token}`;
    try {
      await this.mail.send(passwordResetMail(email, user.locale, url.href));
    } catch (error) {
      // A link nobody received must not count towards the limit.
      await this.prisma.passwordResetToken.deleteMany({ where: { id } });
      throw error;
    }
  }

  /** Sets the password, signs out every device and starts a new session. */
  async reset(input: z.output<typeof resetPasswordSchema>): Promise<Session> {
    const stored = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(input.token) },
      include: { user: { select: { id: true, kind: true } } },
    });
    if (!stored || stored.expiresAt <= new Date())
      throw new BadRequestException('RESET_LINK_INVALID');

    const passwordHash = await hashSecret(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      // Of two requests with the same link, only the one that deletes it goes on.
      const { count } = await tx.passwordResetToken.deleteMany({ where: { id: stored.id } });
      if (count === 0) throw new BadRequestException('RESET_LINK_INVALID');
      await tx.user.update({
        where: { id: stored.userId },
        data: { passwordHash, passwordResets: { deleteMany: {} } },
      });
      await this.tokens.revokeAllFor(stored.userId, tx);
    });
    return this.auth.startSession(stored.user);
  }
}
