import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { MailSender } from '../../src/mail/mail-sender.js';
import { PushSender } from '../../src/notifications/push-sender.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { FakeMailSender } from './fake-mail-sender.js';
import { FakePushSender } from './fake-push-sender.js';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PushSender)
    .useValue(new FakePushSender())
    .overrideProvider(MailSender)
    .useValue(new FakeMailSender())
    .compile();
  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return app;
}

/** Empties every table between tests. */
export async function resetDb(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    'TRUNCATE "PushSubscription", "HabitLog", "HabitReminder", "HabitAssignee", "Habit", "PasswordResetToken", "RefreshToken", "FamilyInvite", "FamilyMember", "Family", "User" CASCADE',
  );
}

let counter = 0;
export async function registerAdult(
  app: INestApplication,
  overrides: Partial<{
    name: string;
    email: string;
    accountType: 'FAMILY' | 'PERSONAL';
    locale: 'ro' | 'en';
  }> = {},
) {
  counter++;
  const body = {
    name: 'Ana',
    email: `parent${counter}-${Date.now()}@example.com`,
    password: 'parola-sigura',
    accountType: 'FAMILY',
    ...overrides,
  };
  const res = await request(app.getHttpServer()).post('/api/auth/register').send(body).expect(201);
  return {
    ...body,
    accessToken: res.body.accessToken as string,
    me: res.body.me,
    cookies: res.headers['set-cookie'],
  };
}

export function fakePush(app: INestApplication): FakePushSender {
  return app.get(PushSender) as FakePushSender;
}

export function fakeMail(app: INestApplication): FakeMailSender {
  return app.get(MailSender) as FakeMailSender;
}
