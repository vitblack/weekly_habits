import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

describe('Family and child accounts (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  async function familyWithChild() {
    const parent = await registerAdult(app);
    const res = await http()
      .post('/api/family/children')
      .set(auth(parent.accessToken))
      .send({ name: 'Alex', birthYear: 2014, pin: '1234' })
      .expect(201);
    const child = res.body.profiles.find((p: { name: string }) => p.name === 'Alex');
    return { parent, child, code: res.body.family.code as string, me: res.body };
  }

  it('lets a parent add children, who become manageable profiles', async () => {
    const { me, child } = await familyWithChild();
    expect(child).toMatchObject({ kind: 'CHILD', name: 'Alex', birthYear: 2014, email: null });
    expect(me.profiles.map((p: { name: string }) => p.name)).toEqual(['Ana', 'Alex']);
    expect(me.family.members.map((m: { role: string }) => m.role)).toEqual(['OWNER', 'CHILD']);
  });

  it('signs a child in with family code, profile and PIN', async () => {
    const { code, child } = await familyWithChild();
    const profiles = await http()
      .post('/api/auth/child/profiles')
      .send({ familyCode: code.toLowerCase() })
      .expect(200);
    expect(profiles.body.children).toEqual([
      expect.objectContaining({ id: child.id, name: 'Alex' }),
    ]);

    await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: child.id, pin: '9999' })
      .expect(401);
    const login = await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: child.id, pin: '1234' })
      .expect(200);
    expect(login.body.me.user.kind).toBe('CHILD');
    // A child only manages their own profile.
    expect(login.body.me.profiles).toHaveLength(1);
  });

  it('rejects an unknown family code', async () => {
    await http().post('/api/auth/child/profiles').send({ familyCode: 'ZZZZZZ' }).expect(401);
  });

  it('does not let children or other families manage a child', async () => {
    const { code, child } = await familyWithChild();
    const childLogin = await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: child.id, pin: '1234' });
    await http()
      .post('/api/family/children')
      .set(auth(childLogin.body.accessToken))
      .send({ name: 'Frate', pin: '1111' })
      .expect(403);

    const stranger = await registerAdult(app, { name: 'Străin' });
    await http()
      .patch(`/api/family/children/${child.id}`)
      .set(auth(stranger.accessToken))
      .send({ name: 'X' })
      .expect(404);
    await http()
      .delete(`/api/family/children/${child.id}`)
      .set(auth(stranger.accessToken))
      .expect(404);
  });

  it('changing a PIN signs the child out everywhere', async () => {
    const { parent, code, child } = await familyWithChild();
    const login = await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: child.id, pin: '1234' });
    await http()
      .patch(`/api/family/children/${child.id}`)
      .set(auth(parent.accessToken))
      .send({ pin: '4321' })
      .expect(200);
    await http().post('/api/auth/refresh').set('Cookie', login.headers['set-cookie']).expect(401);
    await http()
      .post('/api/auth/child/login')
      .send({ familyCode: code, childId: child.id, pin: '4321' })
      .expect(200);
  });

  it('locks a child profile after 5 wrong PINs, until a parent sets a new one', async () => {
    const { parent, code, child } = await familyWithChild();
    const tryPin = (pin: string) =>
      http().post('/api/auth/child/login').send({ familyCode: code, childId: child.id, pin });

    for (let i = 0; i < 4; i++) await tryPin('0000').expect(401);
    const fifth = await tryPin('0000').expect(403);
    expect(fifth.body.message).toBe('PIN_LOCKED');
    // Even the right PIN is refused while locked.
    expect((await tryPin('1234').expect(403)).body.message).toBe('PIN_LOCKED');

    await http()
      .patch(`/api/family/children/${child.id}`)
      .set(auth(parent.accessToken))
      .send({ pin: '2468' })
      .expect(200);
    await tryPin('2468').expect(200);
  });

  it('forgets wrong PINs after a successful sign-in', async () => {
    const { code, child } = await familyWithChild();
    const tryPin = (pin: string) =>
      http().post('/api/auth/child/login').send({ familyCode: code, childId: child.id, pin });
    for (let i = 0; i < 4; i++) await tryPin('0000').expect(401);
    await tryPin('1234').expect(200);
    for (let i = 0; i < 4; i++) await tryPin('0000').expect(401);
    await tryPin('1234').expect(200);
  });

  it('removes a child', async () => {
    const { parent, child } = await familyWithChild();
    const res = await http()
      .delete(`/api/family/children/${child.id}`)
      .set(auth(parent.accessToken))
      .expect(200);
    expect(res.body.profiles).toHaveLength(1);
  });

  it('turns a personal account into a family account', async () => {
    const personal = await registerAdult(app, { accountType: 'PERSONAL', name: 'Ion' });
    await http()
      .post('/api/family/children')
      .set(auth(personal.accessToken))
      .send({ name: 'A', pin: '1234' })
      .expect(403);
    const res = await http()
      .post('/api/family')
      .set(auth(personal.accessToken))
      .send({})
      .expect(201);
    expect(res.body.family).toMatchObject({ name: 'Familia Ion' });
    await http().post('/api/family').set(auth(personal.accessToken)).send({}).expect(409);
  });
});
