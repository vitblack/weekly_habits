import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3100),
  /**
   * Address to listen on; unset: all of them. 127.0.0.1 when the only client is a proxy
   * on the same host.
   */
  HOST: z.string().min(1).optional(),
  DATABASE_URL: z.url(),
  /** Origin of the web app, allowed by CORS and used for cookies. */
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60),
  REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  /** Redis for the notification scheduler; reminders are not sent without it. */
  REDIS_URL: z.url().optional(),
  /** Set to false to run an API instance that does not send scheduled notifications. */
  NOTIFICATIONS_SCHEDULER: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  /**
   * Chromium for PDFs. Unset: the locally installed Google Chrome. In a container,
   * e.g. /usr/bin/chromium.
   */
  CHROMIUM_PATH: z.string().min(1).optional(),
  /** Containers usually cannot give Chromium its sandbox; the HTML it prints is our own. */
  CHROMIUM_NO_SANDBOX: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /**
   * Proxy hops to trust for the client address (rate limits are per address). Set to 1
   * behind one reverse proxy; leave unset when the API faces the internet directly.
   */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  /** Web Push keys (`pnpm --filter @weekly-habits/api vapid`); push is off without them. */
  VAPID_PUBLIC_KEY: z.string().min(1).optional(),
  VAPID_PRIVATE_KEY: z.string().min(1).optional(),
  /** Contact for push services: a mailto: or https: URL. */
  VAPID_SUBJECT: z
    .string()
    .regex(/^(mailto:|https:)/)
    .default('mailto:admin@example.com'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}
