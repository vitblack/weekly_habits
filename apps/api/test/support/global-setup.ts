import { execSync } from 'node:child_process';

/** Brings the test database up to the latest migration before the e2e run. */
export default function setup() {
  execSync('pnpm exec prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: process.env.E2E_DATABASE_URL },
  });
}
