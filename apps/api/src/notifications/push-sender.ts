import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PushPayload } from '@weekly-habits/shared';
import { sendNotification, WebPushError } from 'web-push';
import type { Env } from '../config/env.js';

export interface PushTarget {
  endpoint: string;
  p256dh: string | null;
  auth: string | null;
}

/** `gone`: the device unsubscribed; the subscription should be deleted. */
export type PushResult = 'sent' | 'gone' | 'failed';

/** Delivers one notification to one device. Swapped for a fake in tests. */
export abstract class PushSender {
  /** Public VAPID key for browsers to subscribe with, or null when push is off. */
  abstract readonly publicKey: string | null;
  abstract send(target: PushTarget, payload: PushPayload, ttlSeconds: number): Promise<PushResult>;
}

@Injectable()
export class WebPushSender extends PushSender {
  private readonly logger = new Logger(WebPushSender.name);
  readonly publicKey: string | null;
  private readonly vapid: { subject: string; publicKey: string; privateKey: string } | null;

  constructor(config: ConfigService<Env, true>) {
    super();
    const publicKey = config.get('VAPID_PUBLIC_KEY', { infer: true });
    const privateKey = config.get('VAPID_PRIVATE_KEY', { infer: true });
    this.publicKey = publicKey && privateKey ? publicKey : null;
    this.vapid =
      publicKey && privateKey
        ? { subject: config.get('VAPID_SUBJECT', { infer: true }), publicKey, privateKey }
        : null;
    if (!this.vapid) this.logger.warn('VAPID keys are not set: push notifications are off');
  }

  async send(target: PushTarget, payload: PushPayload, ttlSeconds: number): Promise<PushResult> {
    if (!this.vapid || !target.p256dh || !target.auth) return 'failed';
    try {
      await sendNotification(
        { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
        JSON.stringify(payload),
        { vapidDetails: this.vapid, TTL: ttlSeconds, urgency: 'high', timeout: 10_000 },
      );
      return 'sent';
    } catch (error) {
      if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410))
        return 'gone';
      this.logger.warn(`Push to ${new URL(target.endpoint).host} failed: ${String(error)}`);
      return 'failed';
    }
  }
}
