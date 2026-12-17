import { Body, Controller, Delete, Get, Headers, HttpCode, Post, Put } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  pushActionSchema,
  pushSubscriptionSchema,
  pushUnsubscribeSchema,
  type PushSubscriptionInput,
} from '@weekly-habits/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth-user.js';
import { messagesFor } from '../i18n/messages.js';
import { NotificationsService } from './notifications.service.js';
import { PushService } from './push.service.js';

@Controller('push')
export class PushController {
  constructor(
    private readonly push: PushService,
    private readonly notifications: NotificationsService,
  ) {}

  /** The key browsers subscribe with; null when the server has push turned off. */
  @Get('config')
  async config(@CurrentUser() user: AuthUser) {
    return { publicKey: this.push.publicKey, devices: await this.push.deviceCount(user.id) };
  }

  @Put('subscription')
  @HttpCode(204)
  async subscribe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: pushSubscriptionSchema }) input: PushSubscriptionInput,
    @Headers('user-agent') userAgent?: string,
  ) {
    await this.push.subscribe(user.id, input, userAgent);
  }

  @Delete('subscription')
  @HttpCode(204)
  async unsubscribe(
    @CurrentUser() user: AuthUser,
    @Body({ schema: pushUnsubscribeSchema }) input: { endpoint: string },
  ) {
    await this.push.unsubscribe(user.id, input.endpoint);
  }

  /** Sends a test notification to all of the caller's devices. */
  @Post('test')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async test(@CurrentUser() user: AuthUser) {
    const m = messagesFor(await this.push.localeOf(user.id));
    const sent = await this.push.sendToUser(
      user.id,
      {
        title: m.testTitle,
        body: m.testBody,
        url: '/today',
        tag: 'test',
      },
      5 * 60,
    );
    return { sent };
  }

  /** "Făcut" pressed on a reminder: the service worker sends the token it came with. */
  @Public()
  @Post('action/check-in')
  @HttpCode(204)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async checkIn(@Body({ schema: pushActionSchema }) input: { token: string }) {
    await this.notifications.checkInFromNotification(input.token);
  }
}
