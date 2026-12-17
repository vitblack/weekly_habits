import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/auth-user.js';

@Public()
@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok' };
  }
}
