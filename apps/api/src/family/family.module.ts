import { Global, Module } from '@nestjs/common';
import { MeModule } from '../me/me.module.js';
import { AccessService } from './access.service.js';
import { FamilyController } from './family.controller.js';
import { FamilyService } from './family.service.js';
import { ParentsService } from './parents.service.js';

@Global()
@Module({
  imports: [MeModule],
  controllers: [FamilyController],
  providers: [FamilyService, ParentsService, AccessService],
  exports: [AccessService],
})
export class FamilyModule {}
