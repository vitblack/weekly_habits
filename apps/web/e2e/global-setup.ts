import { execSync } from 'node:child_process';

/**
 * Brings the browser-test database up to the latest migration. Nothing is wiped: every
 * test signs up its own accounts with unique emails.
 */
export default function setup() {
  execSync('pnpm exec prisma migrate deploy', {
    cwd: new URL('../../api', import.meta.url).pathname,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL_E2E },
  });
}
