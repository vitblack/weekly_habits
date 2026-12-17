import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  updateNotificationSettingsSchema,
  updateProfileSchema,
  type UpdateNotificationSettings,
  type UpdateProfileInput,
} from '@weekly-habits/shared';
import { CurrentUser, type AuthUser } from '../common/auth-user.js';
import { MeService } from './me.service.js';

@Controller('me')
export class MeController {
  constructor(private readonly me: MeService) {}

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
}
