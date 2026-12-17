import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { chromium, type Browser } from 'playwright-core';
import type { Env } from '../config/env.js';

/** Pages rendered at the same time; more requests wait their turn. */
const MAX_PARALLEL = 2;

/** Prints HTML to PDF with headless Chromium. One browser, started on first use. */
@Injectable()
export class PdfService implements OnModuleDestroy {
  private readonly logger = new Logger(PdfService.name);
  private browser?: Promise<Browser>;
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly config: ConfigService<Env, true>) {}

  async render(html: string): Promise<Buffer> {
    await this.acquire();
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      try {
        // Only the page itself and its fonts: no other requests.
        await page.route('**/*', (route) => {
          const url = route.request().url();
          const allowed =
            url.startsWith('https://fonts.googleapis.com/') ||
            url.startsWith('https://fonts.gstatic.com/');
          return allowed ? route.continue() : route.abort();
        });
        await page.setContent(html, { waitUntil: 'networkidle', timeout: 15_000 });
        await page.evaluate('document.fonts.ready.then(() => true)');
        return await page.pdf({ preferCSSPageSize: true, printBackground: true });
      } finally {
        await page.close();
      }
    } finally {
      this.release();
    }
  }

  async onModuleDestroy() {
    const browser = await this.browser?.catch(() => undefined);
    await browser?.close();
  }

  private getBrowser(): Promise<Browser> {
    this.browser ??= chromium
      .launch({
        ...(this.config.get('CHROMIUM_PATH', { infer: true })
          ? { executablePath: this.config.get('CHROMIUM_PATH', { infer: true }) }
          : { channel: 'chrome' }),
        chromiumSandbox: !this.config.get('CHROMIUM_NO_SANDBOX', { infer: true }),
      })
      .then((browser) => {
        browser.on('disconnected', () => (this.browser = undefined));
        return browser;
      })
      .catch((error: unknown) => {
        this.browser = undefined;
        this.logger.error(`Chromium did not start: ${String(error)}`);
        throw new ServiceUnavailableException('PDF_UNAVAILABLE');
      });
    return this.browser;
  }

  private async acquire() {
    if (this.running >= MAX_PARALLEL) await new Promise<void>((r) => this.waiting.push(r));
    this.running++;
  }

  private release() {
    this.running--;
    this.waiting.shift()?.();
  }
}
