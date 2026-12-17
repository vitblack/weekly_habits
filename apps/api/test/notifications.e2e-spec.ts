import type { INestApplication } from '@nestjs/common';
import { addDays, localDateTime, todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { NotificationsService } from '../src/notifications/notifications.service.js';
import { createTestApp, fakePush, registerAdult, resetDb } from './support/app.js';

const TZ = 'Europe/Chisinau';

/** The instant when it is `time` on `date` in the test time zone. */
function instantAt(date: string, time: string): Date {
  const guess = Date.parse(`${date}T${time}:00Z`);
  for (let h = -14; h <= 14; h++) {
    const instant = new Date(guess - h * 3_600_000);
    const local = localDateTime(instant, TZ);
    if (local.date === date && local.time === time) return instant;
  }
  throw new Error('no such instant');
}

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

  describe('reminders and summaries', () => {
    const today = () => todayInTimeZone(TZ);
    const plan = (time: string, date = today()) =>
      app.get(NotificationsService).plan(instantAt(date, time));

    async function family() {
      const parent = await registerAdult(app);
      await http()
        .post('/api/family/children')
        .set(auth(parent.accessToken))
        .send({ name: 'Alex', pin: '1234' });
      const me = (
        await http()
          .post('/api/family/children')
          .set(auth(parent.accessToken))
          .send({ name: 'Max', pin: '5678' })
      ).body;
      const [, alex, max] = me.profiles;
      const childToken = (
        await http()
          .post('/api/auth/child/login')
          .send({ familyCode: me.family.code, childId: alex.id, pin: '1234' })
      ).body.accessToken as string;
      return { parent, alex, max, childToken };
    }
    const habit = (token: string, body: Record<string, unknown>) =>
      http()
        .post('/api/habits')
        .set(auth(token))
        .send({ kind: 'DAILY', startDate: addDays(today(), -3), ...body })
        .expect(201)
        .then((r) => r.body as { id: string });
    const addDevice = (token: string, endpoint: string) =>
      http()
        .put('/api/push/subscription')
        .set(auth(token))
        .send({ endpoint, keys: { p256dh: 'BKey', auth: 'auth' } })
        .expect(204);
    const checkIn = (token: string, habitId: string, userId: string) =>
      http()
        .put(`/api/habits/${habitId}/logs`)
        .set(auth(token))
        .send({ userId, date: today() })
        .expect(200);

    it('reminds a child on their device of what is still to do', async () => {
      const { parent, alex, childToken } = await family();
      await addDevice(childToken, 'https://push.example.com/alex');
      const bed = await habit(parent.accessToken, {
        title: 'Îmi fac patul',
        assigneeIds: [alex.id],
        reminderTimes: ['07:30'],
      });
      await habit(parent.accessToken, {
        title: 'Mă spăl pe dinți',
        assigneeIds: [alex.id],
        reminderTimes: ['07:30', '21:00'],
      });

      expect(await plan('07:29')).toEqual([]);
      const [both, ...rest] = await plan('07:30');
      expect(rest).toEqual([]);
      expect(both).toMatchObject({
        userId: alex.id,
        payload: {
          title: 'Ai 2 deprinderi de făcut',
          body: 'Îmi fac patul și Mă spăl pe dinți',
          url: '/today',
        },
      });
      expect(both!.payload.actionToken).toBeUndefined();

      await checkIn(childToken, bed.id, alex.id);
      const [one] = await plan('07:30');
      expect(one!.payload.title).toBe('Mă spăl pe dinți');
      expect(one!.payload.actionToken).toEqual(expect.any(String));
      expect(one!.payload.actionLabel).toBe('Făcut');
      expect(one!.key).toBe(both!.key);
    });

    it('checks a habit in from the notification button', async () => {
      const { parent, alex, childToken } = await family();
      await addDevice(childToken, 'https://push.example.com/alex');
      const bed = await habit(parent.accessToken, {
        title: 'Îmi fac patul',
        assigneeIds: [alex.id],
        reminderTimes: ['07:30'],
      });
      const [reminder] = await plan('07:30');
      const token = reminder!.payload.actionToken!;

      // The button's token is not an access token.
      await http().get('/api/me').set(auth(token)).expect(401);
      await http().post('/api/push/action/check-in').send({ token: 'nope' }).expect(401);

      await http().post('/api/push/action/check-in').send({ token }).expect(204);
      const tracker = await http()
        .get('/api/tracker')
        .query({ from: today(), to: today(), profileIds: alex.id })
        .set(auth(parent.accessToken))
        .expect(200);
      expect(tracker.body.logs).toEqual([
        { habitId: bed.id, userId: alex.id, date: today(), status: 'DONE' },
      ]);
      expect(await plan('07:30')).toEqual([]);
    });

    it('stays silent without a device, with reminders off, or in quiet hours', async () => {
      const { parent, alex } = await family();
      await habit(parent.accessToken, {
        title: 'Citesc',
        assigneeIds: [parent.me.user.id, alex.id],
        reminderTimes: ['22:30'],
      });
      expect(await plan('22:30')).toEqual([]); // nobody has a device

      await addDevice(parent.accessToken, 'https://push.example.com/ana');
      expect(await plan('22:30')).toHaveLength(1);

      await http()
        .patch('/api/me/notifications')
        .set(auth(parent.accessToken))
        .send({ quietHours: { start: '22:00', end: '07:00' } })
        .expect(200);
      expect(await plan('22:30')).toEqual([]);

      await http()
        .patch('/api/me/notifications')
        .set(auth(parent.accessToken))
        .send({ quietHours: null, remindersEnabled: false })
        .expect(200);
      expect(await plan('22:30')).toEqual([]);
    });

    it("sends parents an evening summary of the children's day", async () => {
      const { parent, alex, max } = await family();
      await addDevice(parent.accessToken, 'https://push.example.com/ana');
      await habit(parent.accessToken, { title: 'Îmi fac patul', assigneeIds: [alex.id] });
      await habit(parent.accessToken, { title: 'Spăl vasele', assigneeIds: [alex.id] });
      const read = await habit(parent.accessToken, { title: 'Citesc', assigneeIds: [max.id] });
      await checkIn(parent.accessToken, read.id, max.id);

      const [summary, ...rest] = await plan('20:00');
      expect(rest).toEqual([]);
      expect(summary).toMatchObject({
        userId: parent.me.user.id,
        payload: {
          title: 'Ce a mai rămas azi',
          body: 'Alex: Îmi fac patul și Spăl vasele\nMax: gata tot',
        },
      });
      expect(await plan('19:59')).toEqual([]);
    });

    it('skips the summary when everything is done', async () => {
      const { parent, max } = await family();
      await addDevice(parent.accessToken, 'https://push.example.com/ana');
      const read = await habit(parent.accessToken, { title: 'Citesc', assigneeIds: [max.id] });
      await checkIn(parent.accessToken, read.id, max.id);
      expect(await plan('20:00')).toEqual([]);
    });
  });

  describe('in English', () => {
    const today = () => todayInTimeZone(TZ);

    it('names the family and writes reminders and summaries in the account language', async () => {
      const parent = await registerAdult(app, { name: 'Jane', locale: 'en' });
      expect(parent.me.family.name).toBe("Jane's family");
      await http()
        .put('/api/push/subscription')
        .set(auth(parent.accessToken))
        .send({ endpoint: 'https://push.example.com/jane', keys: { p256dh: 'BKey', auth: 'auth' } })
        .expect(204);
      for (const title of ['Read', 'Walk']) {
        await http()
          .post('/api/habits')
          .set(auth(parent.accessToken))
          .send({
            title,
            kind: 'DAILY',
            startDate: addDays(today(), -1),
            assigneeIds: [parent.me.user.id],
            reminderTimes: ['08:00'],
          })
          .expect(201);
      }
      const service = app.get(NotificationsService);
      const [reminder] = await service.plan(instantAt(today(), '08:00'));
      expect(reminder!.payload).toMatchObject({
        title: 'You have 2 habits to do',
        body: 'Read and Walk',
      });
      const [summary] = await service.plan(instantAt(today(), '20:00'));
      expect(summary!.payload).toMatchObject({ title: 'Still to do today', body: 'Read and Walk' });
    });
  });
});
