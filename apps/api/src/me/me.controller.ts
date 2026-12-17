import { Body, Controller, Delete, Get, Header, HttpCode, Patch, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  deleteAccountSchema,
  todayInTimeZone,
  updateNotificationSettingsSchema,
  updateProfileSchema,
  type DeleteAccountInput,
  type UpdateNotificationSettings,
  type UpdateProfileInput,
} from '@weekly-habits/shared';
import { CurrentUser, type AuthUser } from '../common/auth-user.js';
import { REFRESH_COOKIE, REFRESH_COOKIE_PATH } from '../auth/refresh-cookie.js';
import { MeService } from './me.service.js';
import { PrivacyService } from './privacy.service.js';

@Controller('me')
export class MeController {
  constructor(
    private readonly me: MeService,
    private readonly privacy: PrivacyService,
  ) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.me.getMe(user.id);
  }

  @Patch()
  update(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateProfileSchema }) input: UpdateProfileInput,
  ) {
    return this.me.update(user.id, input);
  }

  @Patch('notifications')
  updateNotifications(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateNotificationSettingsSchema }) input: UpdateNotificationSettings,
  ) {
    return this.me.updateNotifications(user.id, input);
  }

  /** Everything stored about the account (and a parent's children), as a JSON download. */
  @Get('export')
  @Header('Cache-Control', 'no-store')
  async export(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    const data = await this.privacy.export(user);
    const day = todayInTimeZone(data.account.timezone);
    res.setHeader('Content-Disposition', `attachment; filename="deprinderi-${day}.json"`);
    return data;
  }

  @Delete()
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Body({ schema: deleteAccountSchema }) input: DeleteAccountInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.privacy.deleteAccount(user, input.password);
    res.clearCookie(REFRESH_COOKIE, { path: REFRESH_COOKIE_PATH });
  }
}
