import type { INestApplication } from '@nestjs/common';
import { addDays, todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

const today = () => todayInTimeZone('Europe/Chisinau');

describe('Data export and account deletion (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  async function familyWithHistory() {
    const parent = await registerAdult(app);
    const me = (
      await http()
        .post('/api/family/children')
        .set(auth(parent.accessToken))
        .send({ name: 'Alex', pin: '1234', birthYear: 2015 })
    ).body;
    const alex = me.profiles[1];
    const habit = (
      await http()
        .post('/api/habits')
        .set(auth(parent.accessToken))
        .send({
          title: 'Îmi fac patul',
          kind: 'DAILY',
          startDate: addDays(today(), -2),
          assigneeIds: [alex.id],
          reminderTimes: ['07:30'],
        })
    ).body;
    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(parent.accessToken))
      .send({ userId: alex.id, date: today() })
      .expect(200);
    return { parent, alex, habit, code: me.family.code as string };
  }

  it("exports the parent's and children's data as a download", async () => {
    const { parent, alex, habit } = await familyWithHistory();
    const res = await http().get('/api/me/export').set(auth(parent.accessToken)).expect(200);
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="deprinderi-.+\.json"$/,
    );
    expect(res.body).toMatchObject({
      format: 'deprinderi-export/1',
      account: { name: 'Ana', email: parent.email },
      family: {
        members: [
          { name: 'Ana', role: 'OWNER' },
          { name: 'Alex', role: 'CHILD' },
        ],
      },
      habits: [{ id: habit.id, title: 'Îmi fac patul', reminderTimes: ['07:30'] }],
      checkIns: [{ habitId: habit.id, userId: alex.id, date: today(), status: 'DONE' }],
    });
    expect(res.body.profiles.map((p: { name: string }) => p.name)).toEqual(['Ana', 'Alex']);
    // Secrets never leave the server.
    expect(JSON.stringify(res.body)).not.toMatch(/scrypt|passwordHash|pinHash/);
  });

  it('does not let a child export or delete', async () => {
    const { alex, code } = await familyWithHistory();
    const child = await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: alex.id, pin: '1234' });
    await http().get('/api/me/export').set(auth(child.body.accessToken)).expect(403);
    await http()
      .delete('/api/me')
      .set(auth(child.body.accessToken))
      .send({ password: 'x' })
      .expect(403);
  });

  it("deletes a family's last parent together with the children and their history", async () => {
    const { parent, alex, code } = await familyWithHistory();
    await http()
      .delete('/api/me')
      .set(auth(parent.accessToken))
      .send({ password: 'gresita' })
      .expect(400);

    const res = await http()
      .delete('/api/me')
      .set(auth(parent.accessToken))
      .set('Cookie', parent.cookies)
      .send({ password: parent.password })
      .expect(204);
    expect(res.headers['set-cookie']?.[0]).toMatch(/^wh_refresh=;/);

    const prisma = app.get(PrismaService);
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.family.count()).toBe(0);
    expect(await prisma.habit.count()).toBe(0);
    expect(await prisma.habitLog.count()).toBe(0);

    await http().post('/api/auth/refresh').set('Cookie', parent.cookies).expect(401);
    await http()
      .post('/api/auth/login')
      .send({ email: parent.email, password: parent.password })
      .expect(401);
    await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: alex.id, pin: '1234' })
      .expect(401);
  });

  it('deletes a personal account', async () => {
    const user = await registerAdult(app, { accountType: 'PERSONAL' });
    await http()
      .delete('/api/me')
      .set(auth(user.accessToken))
      .send({ password: user.password })
      .expect(204);
    expect(await app.get(PrismaService).user.count()).toBe(0);
  });
});
