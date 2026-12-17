import { Module } from '@nestjs/common';
import { HabitsController } from './habits.controller.js';
import { HabitsService } from './habits.service.js';
import { StatsService } from './stats.service.js';

@Module({
  controllers: [HabitsController],
  providers: [HabitsService, StatsService],
  exports: [HabitsService],
})
export class HabitsModule {}
