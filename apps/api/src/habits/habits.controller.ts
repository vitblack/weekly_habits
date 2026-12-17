import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  checkInSchema,
  createHabitSchema,
  deleteCheckInSchema,
  habitStatusChangeSchema,
  profileFilterSchema,
  statsQuerySchema,
  trackerQuerySchema,
  updateHabitSchema,
  type CreateHabit,
  type StatsQuery,
  type TrackerQuery,
} from '@weekly-habits/shared';
import { z } from 'zod';
import { CurrentUser, type AuthUser } from '../common/auth-user.js';
import { HabitsService } from './habits.service.js';
import { StatsService } from './stats.service.js';

const idSchema = z.uuid();

@Controller()
export class HabitsController {
  constructor(
    private readonly habits: HabitsService,
    private readonly statsService: StatsService,
  ) {}

  @Get('habits')
  list(
    @CurrentUser() user: AuthUser,
    @Query({ schema: profileFilterSchema }) query: { profileIds?: string[] },
  ) {
    return this.habits.list(user, query.profileIds);
  }

  @Post('habits')
  create(@CurrentUser() user: AuthUser, @Body({ schema: createHabitSchema }) input: CreateHabit) {
    return this.habits.create(user, input);
  }

  @Get('habits/:id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: idSchema }) id: string) {
    return this.habits.get(user, id);
  }

  @Patch('habits/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: updateHabitSchema }) input: z.output<typeof updateHabitSchema>,
  ) {
    return this.habits.update(user, id, input);
  }

  @Post('habits/:id/status')
  @HttpCode(200)
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: habitStatusChangeSchema }) body: z.output<typeof habitStatusChangeSchema>,
  ) {
    return this.habits.setStatus(user, id, body.status);
  }

  @Delete('habits/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: idSchema }) id: string) {
    return this.habits.remove(user, id);
  }

  /** One tap: marks the habit done (or skipped) for a person on a day. Idempotent. */
  @Put('habits/:id/logs')
  checkIn(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: checkInSchema }) body: z.output<typeof checkInSchema>,
  ) {
    return this.habits.checkIn(user, id, body);
  }

  @Delete('habits/:id/logs')
  @HttpCode(204)
  undoCheckIn(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Query({ schema: deleteCheckInSchema }) query: z.output<typeof deleteCheckInSchema>,
  ) {
    return this.habits.undoCheckIn(user, id, query);
  }

  /** Habits and check-ins for a date range: feeds the Today, Week and print views. */
  @Get('tracker')
  tracker(
    @CurrentUser() user: AuthUser,
    @Query({ schema: trackerQuerySchema }) query: TrackerQuery,
  ) {
    return this.habits.tracker(user, query);
  }

  /** Progress of one profile: weekly scores, per-habit rates and streaks, formed habits. */
  @Get('stats')
  stats(@CurrentUser() user: AuthUser, @Query({ schema: statsQuerySchema }) query: StatsQuery) {
    return this.statsService.stats(user, query);
  }
}
