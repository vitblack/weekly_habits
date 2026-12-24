import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { UserKind } from '@weekly-habits/shared';
import type { AuthUser } from '../common/auth-user.js';
import type { Env } from '../config/env.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

interface AccessPayload {
  sub: string;
  kind: UserKind;
}

@Injectable()
export class TokensService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  signAccess(user: AuthUser): Promise<string> {
    const payload: AccessPayload = { sub: user.id, kind: user.kind };
    return this.jwt.signAsync(payload, { expiresIn: this.config.get('JWT_ACCESS_TTL_SECONDS') });
  }

  async verifyAccess(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token);
      return { id: payload.sub, kind: payload.kind };
    } catch {
      throw new UnauthorizedException('TOKEN_INVALID');
    }
  }

  /** Creates an opaque refresh token; only its hash is stored. */
  async issueRefresh(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.config.get('REFRESH_TTL_DAYS') * 86_400_000);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: sha256(token), expiresAt },
    });
    return { token, expiresAt };
  }

  /**
   * Exchanges a refresh token for a new one (rotation). Presenting a token that was
   * already used means it leaked: every session of that user is revoked.
   */
  async rotateRefresh(token: string): Promise<{ user: AuthUser; token: string; expiresAt: Date }> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { select: { id: true, kind: true } } },
    });
    if (!stored) throw new UnauthorizedException('REFRESH_INVALID');
    if (stored.revokedAt) {
      await this.revokeAllFor(stored.userId);
      throw new UnauthorizedException('REFRESH_REUSED');
    }
    if (stored.expiresAt < new Date()) throw new UnauthorizedException('REFRESH_EXPIRED');

    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw new UnauthorizedException('REFRESH_REUSED');

    const next = await this.issueRefresh(stored.userId);
    return { user: stored.user, ...next };
  }

  async revokeRefresh(token: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllFor(userId: string, db: Prisma.TransactionClient = this.prisma): Promise<void> {
    await db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
