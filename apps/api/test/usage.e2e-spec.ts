import type { INestApplication } from '@nestjs/common';
import { addDays, todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { formatUsage, usageFigures } from '../src/usage/usage-figures.js';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

describe('Usage figures (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  /** A family with one child and one daily habit of the child's, signed up `age` days ago. */
  async function family(age: number) {
    const parent = await registerAdult(app);
    const familyId = parent.me.family.id as string;
    await prisma.family.update({ where: { id: familyId }, data: { createdAt: daysAgo(age) } });
    const added = await http()
      .post('/api/family/children')
      .set(auth(parent.accessToken))
      .send({ name: 'Alex', pin: '1234' })
      .expect(201);
    const childId = added.body.profiles.find((p: { name: string }) => p.name === 'Alex')
      .id as string;
    const habit = await prisma.habit.create({
      data: {
        createdById: parent.me.user.id,
        title: 'Îmi fac patul',
        kind: 'DAILY',
        startDate: daysAgo(age),
        assignees: { create: { userId: childId } },
      },
    });
    /** Checks the habit in `after` days after the family signed up. */
    const checkIn = (after: number, loggedById: string = parent.me.user.id) =>
      prisma.habitLog.create({
        data: {
          habitId: habit.id,
          userId: childId,
          date: daysAgo(age - after),
          status: 'DONE',
          loggedById,
          loggedAt: daysAgo(age - after),
        },
      });
    return { parent, childId, code: parent.me.family.code as string, checkIn };
  }

  it('is all zeros without accounts', async () => {
    const figures = await usageFigures(prisma);
    expect(figures.families.total).toBe(0);
    expect(figures.weeks).toEqual([1, 2, 3, 4].map((week) => ({ week, reached: 0, active: 0 })));
    expect(formatUsage(figures)).toMatch(/week 1 +too early/);
  });

  it('follows the families week by week, once the week is over', async () => {
    const steady = await family(30);
    for (const day of [1, 8, 15, 22]) await steady.checkIn(day);
    const gaveUp = await family(29);
    await gaveUp.checkIn(6.9);
    const second = await family(15);
    await second.checkIn(7.1);
    // Its second week has only begun, so what it does there does not count yet.
    const recent = await family(10);
    await recent.checkIn(2);
    await recent.checkIn(8);

    const { families, weeks } = await usageFigures(prisma);
    expect(weeks).toEqual([
      { week: 1, reached: 4, active: 3 },
      { week: 2, reached: 3, active: 2 },
      { week: 3, reached: 2, active: 1 },
      { week: 4, reached: 2, active: 1 },
    ]);
    expect(families).toMatchObject({ total: 4, withChildren: 4, activeLast7Days: 1 });
  });

  it('tells children who use the app themselves from those whose parent does', async () => {
    const own = await family(3);
    await http()
      .post('/api/auth/child/login')
      .send({ familyCode: own.code, childId: own.childId, pin: '1234' })
      .expect(200);
    await own.checkIn(1, own.childId);
    const byParent = await family(3);
    await byParent.checkIn(1);

    const { families, children } = await usageFigures(prisma);
    expect(families.activeLast7Days).toBe(2);
    expect(children).toEqual({ total: 2, signedIn: 1, activeLast7Days: 1 });
  });

  it('counts the second parents, the notifications and the personal accounts', async () => {
    const { parent } = await family(1);
    await family(1);
    const invite = await http()
      .post('/api/family/invite')
      .set(auth(parent.accessToken))
      .expect(201);
    const token = new URLSearchParams(new URL(invite.body.url as string).hash.slice(1)).get(
      'token',
    );
    const dan = await registerAdult(app, { accountType: 'PERSONAL' });
    expect((await usageFigures(prisma)).personalAccounts).toBe(1);
    await http().post('/api/family/join').set(auth(dan.accessToken)).send({ token }).expect(200);
    // Two devices, one family.
    await prisma.pushSubscription.createMany({
      data: ['a', 'b'].map((device) => ({
        userId: dan.me.user.id,
        endpoint: `https://push.example.com/${device}`,
      })),
    });

    const { families, personalAccounts } = await usageFigures(prisma);
    expect(families).toMatchObject({ total: 2, withBothParents: 1, withNotifications: 1 });
    expect(personalAccounts).toBe(0);
  });

  it('leaves out the accounts older than the given day', async () => {
    const old = await family(20);
    await old.checkIn(19);
    const oldPersonal = await registerAdult(app, { accountType: 'PERSONAL' });
    await prisma.user.update({
      where: { id: oldPersonal.me.user.id },
      data: { createdAt: daysAgo(20) },
    });
    await family(8);

    const since = addDays(todayInTimeZone('UTC'), -8);
    const figures = await usageFigures(prisma, since);
    expect(figures).toEqual({
      since,
      families: {
        total: 1,
        withChildren: 1,
        withBothParents: 0,
        withNotifications: 0,
        activeLast7Days: 0,
      },
      weeks: [
        { week: 1, reached: 1, active: 0 },
        { week: 2, reached: 0, active: 0 },
        { week: 3, reached: 0, active: 0 },
        { week: 4, reached: 0, active: 0 },
      ],
      children: { total: 1, signedIn: 0, activeLast7Days: 0 },
      personalAccounts: 0,
    });
    expect(formatUsage(figures)).toContain(`since ${since}`);
  });
});
