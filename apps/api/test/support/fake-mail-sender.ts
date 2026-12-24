import { MailSender, type Mail } from '../../src/mail/mail-sender.js';

/** Records emails instead of sending them. */
export class FakeMailSender extends MailSender {
  enabled = true;
  /** Makes the next emails fail, as when Resend is down. */
  failing = false;
  attempts = 0;
  sent: Mail[] = [];

  async send(mail: Mail): Promise<void> {
    this.attempts++;
    if (this.failing) throw new Error('fake failure');
    this.sent.push(mail);
  }

  reset() {
    this.enabled = true;
    this.failing = false;
    this.attempts = 0;
    this.sent = [];
  }
}
