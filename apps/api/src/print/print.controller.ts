import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  addDays,
  isoWeek,
  printQuerySchema,
  startOfIsoWeek,
  type PrintQuery,
} from '@weekly-habits/shared';
import { renderSheetsDocument } from '@weekly-habits/print/server';
import { CurrentUser, type AuthUser } from '../common/auth-user.js';
import { HabitsService } from '../habits/habits.service.js';
import { MeService } from '../me/me.service.js';
import { PdfService } from './pdf.service.js';

@Controller('print')
export class PrintController {
  constructor(
    private readonly habits: HabitsService,
    private readonly me: MeService,
    private readonly pdf: PdfService,
  ) {}

  /** The printed weekly calendar, one A4 landscape page per profile. */
  @Get('pdf')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  async weeklyPdf(
    @CurrentUser() user: AuthUser,
    @Query({ schema: printQuerySchema }) query: PrintQuery,
  ) {
    const monday = startOfIsoWeek(query.week);
    const tracker = await this.habits.tracker(user, {
      from: monday,
      to: addDays(monday, 6),
      profileIds: query.profileIds,
    });
    const { profiles, user: me } = await this.me.getMe(user.id);
    const ids = query.profileIds ?? profiles.map((p) => p.id);
    const chosen = profiles.filter((p) => ids.includes(p.id));

    const html = renderSheetsDocument({
      profiles: chosen,
      habits: tracker.habits,
      logs: tracker.logs,
      monday,
      filled: query.filled,
      locale: query.locale ?? me.locale,
    });
    const pdf = await this.pdf.render(html);
    const { year, week } = isoWeek(monday);
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: `attachment; filename="calendar-${year}-S${String(week).padStart(2, '0')}.pdf"`,
    });
  }
}
