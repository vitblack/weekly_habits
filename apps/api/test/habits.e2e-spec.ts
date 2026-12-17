import type { INestApplication } from '@nestjs/common';
import { addDays, startOfIsoWeek, startOfMonth, todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

const today = () => todayInTimeZone('Europe/Chisinau');

describe('Habits and check-ins (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  async function setup() {
    const parent = await registerAdult(app, { name: 'Ana' });
    const withKids = await http()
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
        .send({ familyCode: withKids.body.family.code, childId: alex.id, pin: '1234' })
    ).body.accessToken as string;
    return { parent, alex, max, childToken };
  }

  const makeHabit = (token: string, body: Record<string, unknown>) =>
    http()
      .post('/api/habits')
      .set(auth(token))
      .send({ title: 'Îmi fac patul', kind: 'DAILY', startDate: addDays(today(), -7), ...body });

  it('creates a habit shared by several children', async () => {
    const { parent, alex, max } = await setup();
    const res = await makeHabit(parent.accessToken, {
      assigneeIds: [alex.id, max.id],
      reminderTimes: ['07:30', '07:30', '20:00'],
    }).expect(201);
    expect(res.body).toMatchObject({
      title: 'Îmi fac patul',
      kind: 'DAILY',
      status: 'ACTIVE',
      weekdays: [],
      reminderTimes: ['07:30', '20:00'],
    });
    expect(res.body.assigneeIds.sort()).toEqual([alex.id, max.id].sort());
  });

  it('validates habit rules', async () => {
    const { parent, alex } = await setup();
    await makeHabit(parent.accessToken, { kind: 'WEEKDAYS', assigneeIds: [alex.id] }).expect(400);
    await makeHabit(parent.accessToken, { kind: 'TIMES_PER_WEEK', assigneeIds: [alex.id] }).expect(
      400,
    );
    await makeHabit(parent.accessToken, { assigneeIds: [] }).expect(400);
    await makeHabit(parent.accessToken, {
      assigneeIds: [alex.id],
      startDate: '2026-05-10',
      endDate: '2026-05-01',
    }).expect(400);
  });

  it('keeps habits within the family', async () => {
    const { parent, alex, childToken } = await setup();
    const stranger = await registerAdult(app, { name: 'Străin' });
    await makeHabit(stranger.accessToken, { assigneeIds: [alex.id] }).expect(403);
    await makeHabit(childToken, { assigneeIds: [alex.id] }).expect(403);

    const habit = (await makeHabit(parent.accessToken, { assigneeIds: [alex.id] })).body;
    await http().get(`/api/habits/${habit.id}`).set(auth(stranger.accessToken)).expect(404);
    await http()
      .patch(`/api/habits/${habit.id}`)
      .set(auth(childToken))
      .send({ title: 'x' })
      .expect(403);
    expect((await http().get('/api/habits').set(auth(childToken))).body).toHaveLength(1);
    expect((await http().get('/api/habits').set(auth(stranger.accessToken))).body).toHaveLength(0);
  });

  it('updates schedule and assignees', async () => {
    const { parent, alex, max } = await setup();
    const habit = (await makeHabit(parent.accessToken, { assigneeIds: [alex.id] })).body;
    const res = await http()
      .patch(`/api/habits/${habit.id}`)
      .set(auth(parent.accessToken))
      .send({
        kind: 'WEEKDAYS',
        weekdays: [0, 2, 4],
        assigneeIds: [max.id],
        reminderTimes: ['18:00'],
      })
      .expect(200);
    expect(res.body).toMatchObject({
      kind: 'WEEKDAYS',
      weekdays: [0, 2, 4],
      assigneeIds: [max.id],
      reminderTimes: ['18:00'],
    });
    await http()
      .patch(`/api/habits/${habit.id}`)
      .set(auth(parent.accessToken))
      .send({ weekdays: [] })
      .expect(400);
  });

  it('lets a child tick their own habit, and undo it', async () => {
    const { parent, alex, max, childToken } = await setup();
    const habit = (await makeHabit(parent.accessToken, { assigneeIds: [alex.id, max.id] })).body;

    const log = await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(childToken))
      .send({ userId: alex.id, date: today() })
      .expect(200);
    expect(log.body).toEqual({ habitId: habit.id, userId: alex.id, date: today(), status: 'DONE' });
    // Ticking twice is harmless.
    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(childToken))
      .send({ userId: alex.id, date: today() })
      .expect(200);
    // A child cannot tick for a sibling; a parent can.
    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(childToken))
      .send({ userId: max.id, date: today() })
      .expect(403);
    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(parent.accessToken))
      .send({ userId: max.id, date: today() })
      .expect(200);

    await http()
      .delete(`/api/habits/${habit.id}/logs`)
      .query({ userId: alex.id, date: today() })
      .set(auth(childToken))
      .expect(204);
    const tracker = await http()
      .get('/api/tracker')
      .query({ from: today(), to: today() })
      .set(auth(parent.accessToken))
      .expect(200);
    expect(tracker.body.logs).toEqual([expect.objectContaining({ userId: max.id })]);
  });

  it('refuses check-ins outside the schedule', async () => {
    const { parent, alex } = await setup();
    const habit = (
      await makeHabit(parent.accessToken, { assigneeIds: [alex.id], startDate: today() })
    ).body;
    const put = (date: string, status = 'DONE') =>
      http()
        .put(`/api/habits/${habit.id}/logs`)
        .set(auth(parent.accessToken))
        .send({ userId: alex.id, date, status });
    await put(addDays(today(), -1)).expect(400); // before the start
    await put(addDays(today(), 1)).expect(400); // future
    await put(today(), 'SKIPPED').expect(400); // not optional
  });

  it('logs monthly goals on the first of the month', async () => {
    const { parent, alex } = await setup();
    const goal = (
      await makeHabit(parent.accessToken, {
        title: 'Termin cartea',
        kind: 'MONTHLY_GOAL',
        assigneeIds: [alex.id],
        startDate: today(),
      })
    ).body;
    const put = (date: string) =>
      http()
        .put(`/api/habits/${goal.id}/logs`)
        .set(auth(parent.accessToken))
        .send({ userId: alex.id, date });
    await put(startOfMonth(today())).expect(200);
    const week = startOfIsoWeek(today());
    const tracker = await http()
      .get('/api/tracker')
      .query({ from: week, to: addDays(week, 6) })
      .set(auth(parent.accessToken));
    expect(tracker.body.logs).toEqual([
      expect.objectContaining({ habitId: goal.id, date: startOfMonth(today()) }),
    ]);
  });

  it('marks a habit as formed: it stops from today but stays in history', async () => {
    const { parent, alex } = await setup();
    const habit = (await makeHabit(parent.accessToken, { assigneeIds: [alex.id] })).body;
    const res = await http()
      .post(`/api/habits/${habit.id}/status`)
      .set(auth(parent.accessToken))
      .send({ status: 'ESTABLISHED' })
      .expect(200);
    expect(res.body).toMatchObject({ status: 'ESTABLISHED', endedOn: today() });

    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(parent.accessToken))
      .send({ userId: alex.id, date: today() })
      .expect(400);
    await http()
      .put(`/api/habits/${habit.id}/logs`)
      .set(auth(parent.accessToken))
      .send({ userId: alex.id, date: addDays(today(), -1) })
      .expect(200);

    const tracker = (q: Record<string, string>) =>
      http().get('/api/tracker').query(q).set(auth(parent.accessToken));
    expect((await tracker({ from: today(), to: today() })).body.habits).toHaveLength(0);
    expect((await tracker({ from: addDays(today(), -1), to: today() })).body.habits).toHaveLength(
      1,
    );

    const reactivated = await http()
      .post(`/api/habits/${habit.id}/status`)
      .set(auth(parent.accessToken))
      .send({ status: 'ACTIVE' })
      .expect(200);
    expect(reactivated.body.endedOn).toBeNull();
  });

  it('filters the tracker by profile and rejects foreign profiles', async () => {
    const { parent, alex, max } = await setup();
    await makeHabit(parent.accessToken, { assigneeIds: [alex.id] });
    await makeHabit(parent.accessToken, { title: 'Citesc', assigneeIds: [max.id] });
    const res = await http()
      .get('/api/tracker')
      .query({ from: today(), to: today(), profileIds: max.id })
      .set(auth(parent.accessToken))
      .expect(200);
    expect(res.body.habits.map((h: { title: string }) => h.title)).toEqual(['Citesc']);

    const stranger = await registerAdult(app, { name: 'Străin' });
    await http()
      .get('/api/tracker')
      .query({ from: today(), to: today(), profileIds: max.id })
      .set(auth(stranger.accessToken))
      .expect(403);
    await http()
      .get('/api/tracker')
      .query({ from: '2026-01-01', to: '2026-06-01' })
      .set(auth(parent.accessToken))
      .expect(400);
  });

  it('deletes a habit with its history', async () => {
    const { parent, alex } = await setup();
    const habit = (await makeHabit(parent.accessToken, { assigneeIds: [alex.id] })).body;
    await http().delete(`/api/habits/${habit.id}`).set(auth(parent.accessToken)).expect(204);
    await http().get(`/api/habits/${habit.id}`).set(auth(parent.accessToken)).expect(404);
  });

  it('reports weekly progress, per-habit rates and formed habits', async () => {
    const { parent, alex, childToken } = await setup();
    const bed = (
      await makeHabit(parent.accessToken, {
        assigneeIds: [alex.id],
        startDate: addDays(startOfIsoWeek(today()), -7),
      })
    ).body;
    const formed = (
      await makeHabit(parent.accessToken, { title: 'Citesc', assigneeIds: [alex.id] })
    ).body;
    for (const date of [today(), addDays(today(), -1)]) {
      await http()
        .put(`/api/habits/${bed.id}/logs`)
        .set(auth(childToken))
        .send({ userId: alex.id, date })
        .expect(200);
    }
    await http()
      .post(`/api/habits/${formed.id}/status`)
      .set(auth(parent.accessToken))
      .send({ status: 'ESTABLISHED' })
      .expect(200);

    const res = await http()
      .get('/api/stats')
      .query({ profileId: alex.id, weeks: 4 })
      .set(auth(childToken))
      .expect(200);
    expect(res.body.weeks).toHaveLength(4);
    expect(res.body.weeks.at(-1).monday).toBe(startOfIsoWeek(today()));
    const lastTwo = res.body.weeks.slice(-2);
    expect(lastTwo.reduce((n: number, w: { done: number }) => n + w.done, 0)).toBe(2);
    expect(res.body.habits).toContainEqual(
      expect.objectContaining({ id: bed.id, done: 2, streak: 2 }),
    );
    expect(res.body.established).toEqual([
      expect.objectContaining({ id: formed.id, title: 'Citesc', endedOn: today() }),
    ]);
    expect(res.body.totalDone).toBe(2);

    // A child sees only their own progress.
    await http()
      .get('/api/stats')
      .query({ profileId: parent.me.user.id })
      .set(auth(childToken))
      .expect(403);
  });
});
