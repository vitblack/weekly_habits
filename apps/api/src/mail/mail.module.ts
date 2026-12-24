import { Module } from '@nestjs/common';
import { MailSender, ResendMailSender } from './mail-sender.js';

@Module({
  providers: [{ provide: MailSender, useClass: ResendMailSender }],
  exports: [MailSender],
})
export class MailModule {}
