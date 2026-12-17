import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// e2e tests truncate tables, so they run against their own database: <name>_test.
const testDatabaseUrl =
  process.env.DATABASE_URL_TEST ??
  process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');

// Read by test/support/global-setup.ts, which runs outside the test workers.
process.env.E2E_DATABASE_URL = testDatabaseUrl;

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: { DATABASE_URL: testDatabaseUrl ?? '', NODE_ENV: 'test' },
    globalSetup: './test/support/global-setup.ts',
  },
});
