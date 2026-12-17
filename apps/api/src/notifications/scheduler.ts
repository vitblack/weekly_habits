import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker, type Job } from 'bullmq';
import type { Env } from '../config/env.js';
import { NotificationsService } from './notifications.service.js';
import type { PlannedNotification } from './planner.js';

const QUEUE = 'notifications';
/** Each tick also looks back this many minutes, so a late tick misses nothing. */
const CATCH_UP_MINUTES = 2;

/**
 * Every minute, works out which reminders and summaries are due and queues one job per
 * notification. Job ids are the notifications' keys, so each is sent once even when
 * ticks overlap or several API instances run.
 */
@Injectable()
export class NotificationScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(NotificationScheduler.name);
  private queue?: Queue;
  private worker?: Worker;

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly notifications: NotificationsService,
  ) {}

  async onApplicationBootstrap() {
    const url = this.config.get('REDIS_URL', { infer: true });
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    if (!this.config.get('NOTIFICATIONS_SCHEDULER', { infer: true })) return;
    if (!url) {
      this.logger.warn('REDIS_URL is not set: scheduled notifications are off');
      return;
    }
    const connection = redisOptions(url);
    this.queue = new Queue(QUEUE, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5_000 },
        // Completed jobs are kept for a while: their ids stop duplicates.
        removeOnComplete: { age: 2 * 24 * 60 * 60 },
        removeOnFail: { age: 7 * 24 * 60 * 60 },
      },
    });
    await this.queue.upsertJobScheduler('tick', { pattern: '* * * * *' }, { name: 'tick' });
    const worker = new Worker(QUEUE, (job: Job) => this.process(job), {
      connection: { ...connection, maxRetriesPerRequest: null },
      concurrency: 10,
    });
    worker.on('failed', (job, error) =>
      this.logger.warn(`Job ${job?.name} ${job?.id} failed: ${error.message}`),
    );
    this.worker = worker;
    this.logger.log('Notification scheduler started');
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }

  private async process(job: Job): Promise<number> {
    if (job.name === 'send') return this.notifications.deliver(job.data as PlannedNotification);
    const minute = Math.floor(Date.now() / 60_000) * 60_000;
    const due: PlannedNotification[] = [];
    for (let i = CATCH_UP_MINUTES; i >= 0; i--) {
      due.push(...(await this.notifications.plan(new Date(minute - i * 60_000))));
    }
    await this.queue!.addBulk(due.map((n) => ({ name: 'send', data: n, opts: { jobId: n.key } })));
    return due.length;
  }
}

function redisOptions(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password ? decodeURIComponent(u.password) : undefined,
    db: u.pathname.length > 1 ? Number(u.pathname.slice(1)) : undefined,
    tls: u.protocol === 'rediss:' ? {} : undefined,
  };
}
