import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Sends one email. Swapped for a fake in tests. */
export abstract class MailSender {
  /** False when the server has no way to send email. */
  abstract readonly enabled: boolean;
  /** Rejects when the email was not accepted for delivery. */
  abstract send(mail: Mail): Promise<void>;
}

/**
 * Sends through Resend's HTTP API. Without an API key, development writes the emails to the
 * log, so that their links can be opened; anywhere else email is off.
 */
@Injectable()
export class ResendMailSender extends MailSender {
  private readonly logger = new Logger(ResendMailSender.name);
  private readonly apiKey: string | undefined;
  private readonly apiUrl: string;
  private readonly from: string | undefined;
  private readonly logOnly: boolean;
  readonly enabled: boolean;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.apiKey = config.get('RESEND_API_KEY', { infer: true });
    this.apiUrl = config.get('RESEND_API_URL', { infer: true });
    this.from = config.get('MAIL_FROM', { infer: true });
    this.logOnly = !this.apiKey && config.get('NODE_ENV', { infer: true }) === 'development';
    this.enabled = Boolean(this.apiKey) || this.logOnly;
    if (!this.enabled) this.logger.warn('RESEND_API_KEY is not set: emails are off');
  }

  async send(mail: Mail): Promise<void> {
    if (this.logOnly) {
      this.logger.log(`Email to ${mail.to}: ${mail.subject}\n${mail.text}`);
      return;
    }
    if (!this.apiKey) throw new Error('RESEND_API_KEY is not set');
    const res = await fetch(new URL('/emails', this.apiUrl), {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.from, ...mail, to: [mail.to] }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok)
      throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}
