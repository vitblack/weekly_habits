import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  it('registers a family account with its own family', async () => {
    const { me, cookies } = await registerAdult(app, { name: 'Ana', accountType: 'FAMILY' });
    expect(me.user).toMatchObject({ name: 'Ana', kind: 'ADULT' });
    expect(me.family.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(me.family.members).toHaveLength(1);
    expect(me.family.members[0].role).toBe('OWNER');
    expect(String(cookies)).toContain('wh_refresh=');
    expect(String(cookies)).toContain('HttpOnly');
  });

  it('registers a personal account without a family', async () => {
    const { me } = await registerAdult(app, { accountType: 'PERSONAL' });
    expect(me.family).toBeNull();
    expect(me.profiles).toHaveLength(1);
  });

  it('rejects a duplicate email and invalid input', async () => {
    const { email } = await registerAdult(app);
    await http()
      .post('/api/auth/register')
      .send({
        name: 'B',
        email: email.toUpperCase(),
        password: 'parola-sigura',
        accountType: 'PERSONAL',
      })
      .expect(409);
    const res = await http()
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: '123', accountType: 'X' })
      .expect(400);
    expect(res.body.message.length).toBeGreaterThanOrEqual(4);
  });

  it('logs in and reads /me with the access token', async () => {
    const { email, password } = await registerAdult(app);
    const login = await http().post('/api/auth/login').send({ email, password }).expect(200);
    const me = await http()
      .get('/api/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(me.body.user.email).toBe(email);
  });

  it('rejects a wrong password and missing tokens', async () => {
    const { email } = await registerAdult(app);
    await http().post('/api/auth/login').send({ email, password: 'gresit-gresit' }).expect(401);
    await http().get('/api/me').expect(401);
    await http().get('/api/me').set('Authorization', 'Bearer nonsense').expect(401);
  });

  it('rotates refresh tokens and revokes everything when one is reused', async () => {
    const { cookies } = await registerAdult(app);
    const first = await http().post('/api/auth/refresh').set('Cookie', cookies).expect(200);
    expect(first.body.accessToken).toBeTruthy();
    const rotated = first.headers['set-cookie'];

    // The original token was used once already: presenting it again is a reuse.
    await http().post('/api/auth/refresh').set('Cookie', cookies).expect(401);
    // ...which also revokes the token it was rotated into.
    await http().post('/api/auth/refresh').set('Cookie', rotated).expect(401);
  });

  it('gives mobile clients the refresh token in the body', async () => {
    const { email, password } = await registerAdult(app);
    const login = await http()
      .post('/api/auth/login')
      .set('X-Client', 'mobile')
      .send({ email, password })
      .expect(200);
    expect(login.headers['set-cookie']).toBeUndefined();
    const refreshed = await http()
      .post('/api/auth/refresh')
      .send({ refreshToken: login.body.refreshToken })
      .set('X-Client', 'mobile')
      .expect(200);
    expect(refreshed.body.refreshToken).not.toBe(login.body.refreshToken);
  });

  it('logs out by revoking the refresh token', async () => {
    const { cookies } = await registerAdult(app);
    await http().post('/api/auth/logout').set('Cookie', cookies).expect(204);
    await http().post('/api/auth/refresh').set('Cookie', cookies).expect(401);
  });

  it('changes the password and signs out other devices', async () => {
    const user = await registerAdult(app);
    const otherDevice = await http()
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(200);

    await http().post('/api/auth/password').send({}).expect(401);
    const wrong = await http()
      .post('/api/auth/password')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ currentPassword: 'gresit', newPassword: 'parola-noua-1' })
      .expect(400);
    expect(wrong.body.message).toBe('WRONG_PASSWORD');

    const changed = await http()
      .post('/api/auth/password')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ currentPassword: user.password, newPassword: 'parola-noua-1' })
      .expect(200);
    expect(changed.body.accessToken).toEqual(expect.any(String));
    expect(changed.headers['set-cookie']?.[0]).toContain('wh_refresh=');

    await http()
      .post('/api/auth/refresh')
      .set('Cookie', otherDevice.headers['set-cookie'])
      .expect(401);
    await http()
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(401);
    await http()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'parola-noua-1' })
      .expect(200);
  });
});
