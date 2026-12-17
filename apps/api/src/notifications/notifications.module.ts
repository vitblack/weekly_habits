import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { HabitsModule } from '../habits/habits.module.js';
import { ActionTokens } from './action-token.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationPlanner } from './planner.js';
import { PushSender, WebPushSender } from './push-sender.js';
import { PushController } from './push.controller.js';
import { PushService } from './push.service.js';
import { NotificationScheduler } from './scheduler.js';

@Module({
  imports: [HabitsModule, JwtModule.register({})],
  controllers: [PushController],
  providers: [
    PushService,
    { provide: PushSender, useClass: WebPushSender },
    ActionTokens,
    NotificationPlanner,
    NotificationsService,
    NotificationScheduler,
  ],
  exports: [PushService, NotificationsService],
})
export class NotificationsModule {}
