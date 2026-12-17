import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, fakePush, registerAdult, resetDb } from './support/app.js';

describe('Notifications (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDb(app);
    fakePush(app).reset();
  });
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

  describe('devices', () => {
    const device = (endpoint: string) => ({
      endpoint,
      keys: { p256dh: 'BPublicKeyOfTheBrowser', auth: 'secret-auth' },
    });

    it('subscribes a device, sends a test and unsubscribes', async () => {
      const parent = await registerAdult(app);
      const config = await http().get('/api/push/config').set(auth(parent.accessToken)).expect(200);
      expect(config.body).toEqual({ publicKey: 'test-public-key', devices: 0 });

      await http()
        .put('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send(device('https://push.example.com/a'))
        .expect(204);
      // Subscribing again is harmless.
      await http()
        .put('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send(device('https://push.example.com/a'))
        .expect(204);

      const test = await http().post('/api/push/test').set(auth(parent.accessToken)).expect(201);
      expect(test.body).toEqual({ sent: 1 });
      expect(fakePush(app).sent[0]).toMatchObject({
        endpoint: 'https://push.example.com/a',
        payload: { url: '/today', tag: 'test' },
      });

      await http()
        .delete('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send({ endpoint: 'https://push.example.com/a' })
        .expect(204);
      const after = await http().get('/api/push/config').set(auth(parent.accessToken));
      expect(after.body.devices).toBe(0);
    });

    it('moves a device to whoever subscribes with it last', async () => {
      const first = await registerAdult(app);
      const second = await registerAdult(app);
      for (const user of [first, second]) {
        await http()
          .put('/api/push/subscription')
          .set(auth(user.accessToken))
          .send(device('https://push.example.com/shared'))
          .expect(204);
      }
      expect((await http().get('/api/push/config').set(auth(first.accessToken))).body.devices).toBe(
        0,
      );
      expect(
        (await http().get('/api/push/config').set(auth(second.accessToken))).body.devices,
      ).toBe(1);
    });

    it('forgets devices the push service reports as gone', async () => {
      const parent = await registerAdult(app);
      await http()
        .put('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send(device('https://push.example.com/gone'))
        .expect(204);
      const test = await http().post('/api/push/test').set(auth(parent.accessToken)).expect(201);
      expect(test.body).toEqual({ sent: 0 });
      expect(
        (await http().get('/api/push/config').set(auth(parent.accessToken))).body.devices,
      ).toBe(0);
    });

    it('rejects a malformed subscription', async () => {
      const parent = await registerAdult(app);
      await http()
        .put('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send({ endpoint: 'not-a-url', keys: {} })
        .expect(400);
    });
  });
});
