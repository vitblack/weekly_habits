import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { Env } from './config/env.js';

/** Shared by main.ts and the e2e tests, so tests run the app as it runs in production. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Behind a reverse proxy the client address comes from X-Forwarded-For.
  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  if (trustProxy) app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  app.setGlobalPrefix('api');
  // Security headers; the API serves JSON only, so the strictest content policy fits.
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"] } } }));
  app.use(cookieParser());
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCors({ origin: config.get('WEB_ORIGIN'), credentials: true });
}
