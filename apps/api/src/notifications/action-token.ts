import { createHmac } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { LocalDate } from '@weekly-habits/shared';
import type { Env } from '../config/env.js';

export interface CheckInAction {
  userId: string;
  habitId: string;
  date: LocalDate;
}

interface ActionPayload {
  sub: string;
  hid: string;
  d: LocalDate;
}

/**
 * Signs the "Făcut" button of a reminder: it checks in one habit, for one person, on one
 * day. Signed with a key derived for this purpose only, so it never passes as an access token.
 */
@Injectable()
export class ActionTokens {
  private readonly secret: string;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.secret = createHmac('sha256', config.get('JWT_ACCESS_SECRET'))
      .update('push-action-v1')
      .digest('base64url');
  }

  sign(action: CheckInAction): Promise<string> {
    const payload: ActionPayload = { sub: action.userId, hid: action.habitId, d: action.date };
    return this.jwt.signAsync(payload, { secret: this.secret, expiresIn: 36 * 60 * 60 });
  }

  async verify(token: string): Promise<CheckInAction> {
    try {
      const p = await this.jwt.verifyAsync<ActionPayload>(token, { secret: this.secret });
      return { userId: p.sub, habitId: p.hid, date: p.d };
    } catch {
      throw new UnauthorizedException('ACTION_TOKEN_INVALID');
    }
  }
}
