import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import {
  changePasswordSchema,
  childLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthResponse,
  type ChangePasswordInput,
} from '@weekly-habits/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { Authenticated, CurrentUser, Public, type AuthUser } from '../common/auth-user.js';
import type { Env } from '../config/env.js';
import { AuthService, type Session } from './auth.service.js';
import { PasswordResetService } from './password-reset.service.js';
import { REFRESH_COOKIE, REFRESH_COOKIE_PATH } from './refresh-cookie.js';

const familyCodeSchema = childLoginSchema.pick({ familyCode: true });
const refreshBodySchema = z.object({ refreshToken: z.string().optional() }).default({});

/**
 * The web app keeps the refresh token in an httpOnly cookie. Native apps send
 * `X-Client: mobile`, get the refresh token in the body and send it back in the body.
 */
@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(
    @Body({ schema: registerSchema }) input: z.output<typeof registerSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(await this.auth.register(input), req, res);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body({ schema: loginSchema }) input: z.output<typeof loginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(await this.auth.login(input), req, res);
  }

  @Post('child/profiles')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  childProfiles(@Body({ schema: familyCodeSchema }) input: z.output<typeof familyCodeSchema>) {
    return this.auth.childProfiles(input.familyCode);
  }

  @Post('child/login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async childLogin(
    @Body({ schema: childLoginSchema }) input: z.output<typeof childLoginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(await this.auth.childLogin(input), req, res);
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Body({ schema: refreshBodySchema }) body: z.output<typeof refreshBodySchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = this.readRefresh(req, body.refreshToken);
    if (!token) throw new UnauthorizedException('REFRESH_MISSING');
    try {
      return this.respond(await this.auth.refresh(token), req, res);
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw error;
    }
  }

  @Post('password')
  @HttpCode(200)
  @Authenticated()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body({ schema: changePasswordSchema }) input: ChangePasswordInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(await this.auth.changePassword(user, input), req, res);
  }

  /** Answers the same whether or not the address has an account. */
  @Post('password/forgot')
  @HttpCode(204)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgotPassword(
    @Body({ schema: forgotPasswordSchema }) input: z.output<typeof forgotPasswordSchema>,
  ) {
    this.passwordReset.request(input.email);
  }

  @Post('password/reset')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) input: z.output<typeof resetPasswordSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respond(await this.passwordReset.reset(input), req, res);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Body({ schema: refreshBodySchema }) body: z.output<typeof refreshBodySchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = this.readRefresh(req, body.refreshToken);
    if (token) await this.auth.logout(token);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  respond(session: Session, req: Request, res: Response): AuthResponse & { refreshToken?: string } {
    if (req.headers['x-client'] === 'mobile') {
      return {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
        me: session.me,
      };
    }
    res.cookie(REFRESH_COOKIE, session.refreshToken, {
      ...this.cookieOptions(),
      expires: session.refreshExpiresAt,
    });
    return { accessToken: session.accessToken, me: session.me };
  }

  private readRefresh(req: Request, fromBody: string | undefined): string | undefined {
    const cookies = req.cookies as Record<string, string> | undefined;
    return fromBody ?? cookies?.[REFRESH_COOKIE];
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.config.get('NODE_ENV') === 'production',
      path: REFRESH_COOKIE_PATH,
    };
  }
}
