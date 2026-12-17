import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

describe('Notifications (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  describe('settings', () => {
    it('starts with reminders and an 8 pm summary, and saves changes', async () => {
      const parent = await registerAdult(app);
      expect(parent.me.notifications).toEqual({
        remindersEnabled: true,
        summaryEnabled: true,
        summaryTime: '20:00',
        quietHours: null,
      });

      const res = await http()
        .patch('/api/me/notifications')
        .set(auth(parent.accessToken))
        .send({ summaryTime: '19:30', quietHours: { start: '22:00', end: '07:00' } })
        .expect(200);
      expect(res.body.notifications).toEqual({
        remindersEnabled: true,
        summaryEnabled: true,
        summaryTime: '19:30',
        quietHours: { start: '22:00', end: '07:00' },
      });

      const cleared = await http()
        .patch('/api/me/notifications')
        .set(auth(parent.accessToken))
        .send({ quietHours: null, remindersEnabled: false })
        .expect(200);
      expect(cleared.body.notifications).toMatchObject({
        remindersEnabled: false,
        summaryTime: '19:30',
        quietHours: null,
      });
    });

    it('rejects an invalid time', async () => {
      const parent = await registerAdult(app);
      await http()
        .patch('/api/me/notifications')
        .set(auth(parent.accessToken))
        .send({ summaryTime: '25:00' })
        .expect(400);
    });
  });
});
