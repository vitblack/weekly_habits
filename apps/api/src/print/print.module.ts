import { Module } from '@nestjs/common';
import { HabitsModule } from '../habits/habits.module.js';
import { MeModule } from '../me/me.module.js';
import { PdfService } from './pdf.service.js';
import { PrintController } from './print.controller.js';

@Module({
  imports: [HabitsModule, MeModule],
  controllers: [PrintController],
  providers: [PdfService],
})
export class PrintModule {}
