import type { INestApplication } from '@nestjs/common';
import { todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

describe('The second parent (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const today = () => todayInTimeZone('Europe/Chisinau');

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  async function addChild(token: string, name = 'Alex') {
    const res = await http()
      .post('/api/family/children')
      .set(auth(token))
      .send({ name, pin: '1234' })
      .expect(201);
    return res.body.profiles.find((p: { name: string }) => p.name === name) as { id: string };
  }

  async function addHabit(token: string, title: string, assigneeIds: string[]) {
    const res = await http()
      .post('/api/habits')
      .set(auth(token))
      .send({
        title,
        kind: 'DAILY',
        startDate: today(),
        assigneeIds,
        reminderTimes: ['07:30'],
      })
      .expect(201);
    return res.body as { id: string };
  }

  const checkIn = (token: string, habitId: string, userId: string) =>
    http()
      .put(`/api/habits/${habitId}/logs`)
      .set(auth(token))
      .send({ userId, date: today(), status: 'DONE' });

  async function invite(token: string): Promise<string> {
    const res = await http().post('/api/family/invite').set(auth(token)).expect(201);
    const url = new URL(res.body.url as string);
    expect(url.pathname).toBe('/join');
    // Never in the path or the query, which end up in logs.
    expect(url.search).toBe('');
    return new URLSearchParams(url.hash.slice(1)).get('token')!;
  }

  const join = (token: string, inviteToken: string) =>
    http().post('/api/family/join').set(auth(token)).send({ token: inviteToken });

  /** Ana (owner), Dan (second parent) and their child Alex. */
  async function twoParents() {
    const ana = await registerAdult(app, { name: 'Ana' });
    const alex = await addChild(ana.accessToken);
    const dan = await registerAdult(app, { name: 'Dan', accountType: 'PERSONAL' });
    const joined = await join(dan.accessToken, await invite(ana.accessToken)).expect(200);
    return { ana, dan, alex, joined: joined.body };
  }

  it('shows who invites and where, without an account', async () => {
    const ana = await registerAdult(app, { name: 'Ana' });
    const token = await invite(ana.accessToken);
    const res = await http().post('/api/family/invite/preview').send({ token }).expect(200);
    expect(res.body).toEqual({
      familyId: ana.me.family.id,
      familyName: 'Familia Ana',
      invitedBy: 'Ana',
    });
    // Only a hash of the token is stored.
    const stored = await app.get(PrismaService).familyInvite.findFirstOrThrow();
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it('lets the second parent manage the children, but not the other parent', async () => {
    const { ana, dan, alex, joined } = await twoParents();
    expect(joined.profiles.map((p: { name: string }) => p.name)).toEqual(['Dan', 'Alex']);
    expect(joined.family.members.map((m: { role: string }) => m.role)).toEqual([
      'OWNER',
      'PARENT',
      'CHILD',
    ]);

    const childs = await addHabit(ana.accessToken, 'Îmi fac patul', [alex.id]);
    const anas = await addHabit(ana.accessToken, 'Citesc', [ana.me.user.id]);
    const seen = await http().get('/api/habits').set(auth(dan.accessToken)).expect(200);
    expect(seen.body.map((h: { id: string }) => h.id)).toEqual([childs.id]);
    await http()
      .patch(`/api/habits/${childs.id}`)
      .set(auth(dan.accessToken))
      .send({ title: 'Patul' })
      .expect(200);
    await checkIn(dan.accessToken, childs.id, alex.id).expect(200);
    await http().get(`/api/habits/${anas.id}`).set(auth(dan.accessToken)).expect(404);
    await addChild(dan.accessToken, 'Max');
  });

  it('accepts a link once, and only the newest one', async () => {
    const ana = await registerAdult(app, { name: 'Ana' });
    const dan = await registerAdult(app, { name: 'Dan', accountType: 'PERSONAL' });
    const first = await invite(ana.accessToken);
    const second = await invite(ana.accessToken);
    const replaced = await join(dan.accessToken, first).expect(400);
    expect(replaced.body.message).toBe('INVITE_INVALID');

    await join(dan.accessToken, second).expect(200);
    const eve = await registerAdult(app, { name: 'Eva', accountType: 'PERSONAL' });
    await join(eve.accessToken, second).expect(400);
    await http().post('/api/family/invite/preview').send({ token: second }).expect(400);
  });

  it('refuses an expired link', async () => {
    const ana = await registerAdult(app);
    const dan = await registerAdult(app, { accountType: 'PERSONAL' });
    const token = await invite(ana.accessToken);
    await app
      .get(PrismaService)
      .familyInvite.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await http().post('/api/family/invite/preview').send({ token }).expect(400);
    await join(dan.accessToken, token).expect(400);
  });

  it('lets one of two people with the same link in', async () => {
    const ana = await registerAdult(app);
    const token = await invite(ana.accessToken);
    const guests = await Promise.all([
      registerAdult(app, { name: 'Dan', accountType: 'PERSONAL' }),
      registerAdult(app, { name: 'Eva', accountType: 'PERSONAL' }),
    ]);
    const answers = await Promise.all(guests.map((g) => join(g.accessToken, token)));
    expect(answers.map((r) => r.status).sort()).toEqual([200, 400]);
    expect(await app.get(PrismaService).familyMember.count()).toBe(2);
  });

  it('has room for two parents', async () => {
    const { ana } = await twoParents();
    const res = await http().post('/api/family/invite').set(auth(ana.accessToken)).expect(409);
    expect(res.body.message).toBe('FAMILY_FULL');
  });

  it('replaces an empty family of the one who joins, but not one with children', async () => {
    const ana = await registerAdult(app, { name: 'Ana' });
    const token = await invite(ana.accessToken);
    // The one who made the link opened it.
    expect((await join(ana.accessToken, token).expect(409)).body.message).toBe('ALREADY_IN_FAMILY');

    const dan = await registerAdult(app, { name: 'Dan', accountType: 'FAMILY' });
    const child = await addChild(dan.accessToken, 'Max');
    expect((await join(dan.accessToken, token).expect(409)).body.message).toBe('ALREADY_IN_FAMILY');

    await http().delete(`/api/family/children/${child.id}`).set(auth(dan.accessToken)).expect(200);
    const joined = await join(dan.accessToken, token).expect(200);
    expect(joined.body.family.id).toBe(ana.me.family.id);
    expect(await app.get(PrismaService).family.count()).toBe(1);
  });

  it('is not for children', async () => {
    const ana = await registerAdult(app);
    const alex = await addChild(ana.accessToken);
    const child = await http()
      .post('/api/auth/child/login')
      .send({ familyCode: ana.me.family.code, childId: alex.id, pin: '1234' });
    const token = child.body.accessToken as string;
    await http().post('/api/family/invite').set(auth(token)).expect(403);
    await join(token, await invite(ana.accessToken)).expect(403);
    await http().delete(`/api/family/parents/${ana.me.user.id}`).set(auth(token)).expect(403);
  });

  it('lets the owner remove the other parent, who keeps only what is theirs', async () => {
    const { ana, dan, alex } = await twoParents();
    const own = await addHabit(dan.accessToken, 'Alerg', [dan.me.user.id]);
    const childs = await addHabit(dan.accessToken, 'Îmi fac patul', [alex.id]);
    const shared = await addHabit(dan.accessToken, 'Citim', [dan.me.user.id, alex.id]);
    await checkIn(dan.accessToken, shared.id, dan.me.user.id).expect(200);
    await checkIn(dan.accessToken, shared.id, alex.id).expect(200);

    // Only the owner may remove someone else.
    const refused = await http()
      .delete(`/api/family/parents/${ana.me.user.id}`)
      .set(auth(dan.accessToken))
      .expect(403);
    expect(refused.body.message).toBe('OWNER_ONLY');

    const res = await http()
      .delete(`/api/family/parents/${dan.me.user.id}`)
      .set(auth(ana.accessToken))
      .expect(200);
    expect(res.body.family.members.map((m: { name: string }) => m.name)).toEqual(['Ana', 'Alex']);

    // Dan: a personal account with his habit and his own copy of the shared one.
    const me = await http().get('/api/me').set(auth(dan.accessToken)).expect(200);
    expect(me.body.family).toBeNull();
    const dans = await http().get('/api/habits').set(auth(dan.accessToken)).expect(200);
    expect(dans.body).toMatchObject([
      { id: own.id, title: 'Alerg' },
      { title: 'Citim', assigneeIds: [dan.me.user.id], reminderTimes: ['07:30'] },
    ]);
    const copy = dans.body[1] as { id: string };
    expect(copy.id).not.toBe(shared.id);
    await http().get(`/api/habits/${childs.id}`).set(auth(dan.accessToken)).expect(404);
    await checkIn(dan.accessToken, shared.id, alex.id).expect(404);

    // Ana can edit the child's half, and both histories are whole.
    await http()
      .patch(`/api/habits/${shared.id}`)
      .set(auth(ana.accessToken))
      .send({ title: 'Citește' })
      .expect(200);
    const logs = await app.get(PrismaService).habitLog.findMany({ orderBy: { userId: 'asc' } });
    expect(logs).toHaveLength(2);
    expect(logs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          habitId: shared.id,
          userId: alex.id,
          loggedById: ana.me.user.id,
        }),
        expect.objectContaining({
          habitId: copy.id,
          userId: dan.me.user.id,
          loggedById: dan.me.user.id,
        }),
      ]),
    );

    // Dan deleting his account later takes nothing from the child.
    await http()
      .delete('/api/me')
      .set(auth(dan.accessToken))
      .send({ password: dan.password })
      .expect(204);
    const left = await http().get('/api/habits').set(auth(ana.accessToken)).expect(200);
    expect(left.body.map((h: { id: string }) => h.id).sort()).toEqual(
      [childs.id, shared.id].sort(),
    );
  });

  it('lets the owner leave when there is another parent, who becomes the owner', async () => {
    const { ana, dan, alex } = await twoParents();
    const habit = await addHabit(ana.accessToken, 'Îmi fac patul', [alex.id]);
    const left = await http()
      .delete(`/api/family/parents/${ana.me.user.id}`)
      .set(auth(ana.accessToken))
      .expect(200);
    expect(left.body.family).toBeNull();
    const me = await http().get('/api/me').set(auth(dan.accessToken)).expect(200);
    expect(me.body.family.members).toMatchObject([
      { name: 'Dan', role: 'OWNER' },
      { name: 'Alex', role: 'CHILD' },
    ]);
    await http()
      .patch(`/api/habits/${habit.id}`)
      .set(auth(dan.accessToken))
      .send({ title: 'Patul' })
      .expect(200);

    // The last parent cannot leave the children behind.
    const last = await http()
      .delete(`/api/family/parents/${dan.me.user.id}`)
      .set(auth(dan.accessToken))
      .expect(409);
    expect(last.body.message).toBe('LAST_PARENT');
  });

  it('keeps the family when one of two parents deletes their account', async () => {
    const { ana, dan, alex } = await twoParents();
    const habit = await addHabit(ana.accessToken, 'Îmi fac patul', [alex.id]);
    await checkIn(ana.accessToken, habit.id, alex.id).expect(200);
    await http()
      .delete('/api/me')
      .set(auth(ana.accessToken))
      .send({ password: ana.password })
      .expect(204);

    const me = await http().get('/api/me').set(auth(dan.accessToken)).expect(200);
    expect(me.body.family.members).toMatchObject([
      { name: 'Dan', role: 'OWNER' },
      { name: 'Alex' },
    ]);
    const habits = await http().get('/api/habits').set(auth(dan.accessToken)).expect(200);
    expect(habits.body).toMatchObject([{ id: habit.id, createdById: dan.me.user.id }]);
    expect(await app.get(PrismaService).habitLog.count()).toBe(1);
  });
});
