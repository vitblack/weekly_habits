import { Module } from '@nestjs/common';
import { MeController } from './me.controller.js';
import { MeService } from './me.service.js';
import { PrivacyService } from './privacy.service.js';

@Module({
  controllers: [MeController],
  providers: [MeService, PrivacyService],
  exports: [MeService],
})
export class MeModule {}
