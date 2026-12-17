import type { PushPayload } from '@weekly-habits/shared';
import {
  PushSender,
  type PushResult,
  type PushTarget,
} from '../../src/notifications/push-sender.js';

/** Records notifications instead of sending them. Endpoints containing "gone" act unsubscribed. */
export class FakePushSender extends PushSender {
  readonly publicKey = 'test-public-key';
  sent: { endpoint: string; payload: PushPayload; ttlSeconds: number }[] = [];

  async send(target: PushTarget, payload: PushPayload, ttlSeconds: number): Promise<PushResult> {
    if (target.endpoint.includes('gone')) return 'gone';
    this.sent.push({ endpoint: target.endpoint, payload, ttlSeconds });
    return 'sent';
  }

  reset() {
    this.sent = [];
  }
}
