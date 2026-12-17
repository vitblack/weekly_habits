import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

/**
 * Browser tests against a real API and database. They start their own servers on other
 * ports (API 3200, web 5273) and use their own database, <name>_e2e, so they never touch
 * the development data or the dev servers.
 */
const apiEnv = new URL('../api/.env', import.meta.url).pathname;
if (!process.env.DATABASE_URL && existsSync(apiEnv)) process.loadEnvFile(apiEnv);

const databaseUrl =
  process.env.DATABASE_URL_E2E ??
  process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?|$)/, '/$1_e2e$2');
if (!databaseUrl) throw new Error('Set DATABASE_URL (or apps/api/.env) for the browser tests');
process.env.DATABASE_URL_E2E = databaseUrl;

const API_PORT = 3200;
const WEB_PORT = 5273;
const webOrigin = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: webOrigin,
    // The installed Google Chrome; CI runners have it too.
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    locale: 'ro-RO',
    timezoneId: 'Europe/Chisinau',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    { name: 'desktop', use: { viewport: { width: 1280, height: 860 } } },
  ],
  webServer: [
    {
      command: 'node dist/main.js',
      cwd: '../api',
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
      env: {
        PORT: String(API_PORT),
        DATABASE_URL: databaseUrl,
        WEB_ORIGIN: webOrigin,
        // Turns off rate limits and the notification scheduler.
        NODE_ENV: 'test',
        JWT_ACCESS_SECRET:
          process.env.JWT_ACCESS_SECRET ?? 'e2e-only-secret-that-is-long-enough-for-validation',
      },
    },
    {
      // The production build, served as it will be deployed.
      command: `pnpm exec vite build --logLevel warn && pnpm exec vite preview --port ${WEB_PORT} --strictPort`,
      url: webOrigin,
      reuseExistingServer: false,
      env: { API_URL: `http://localhost:${API_PORT}` },
    },
  ],
});
