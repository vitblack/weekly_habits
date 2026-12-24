import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, fakeMail, registerAdult, resetDb } from './support/app.js';

describe('Password reset (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    fakeMail(app).reset();
    await resetDb(app);
  });
  afterAll(() => app.close());

  const forgot = (email: string) => http().post('/api/auth/password/forgot').send({ email });
  const reset = (token: string, newPassword = 'parola-noua-1') =>
    http().post('/api/auth/password/reset').send({ token, newPassword });
  const login = (email: string, password: string) =>
    http().post('/api/auth/login').send({ email, password });

  /** Asks for a link and returns the token in the email, which is sent after the answer. */
  async function requestToken(email: string): Promise<string> {
    const before = fakeMail(app).sent.length;
    await forgot(email).expect(204);
    await vi.waitFor(() => expect(fakeMail(app).sent).toHaveLength(before + 1));
    return /\/reset-password#token=([\w-]+)/.exec(fakeMail(app).sent.at(-1)!.text)![1]!;
  }

  it('sets a new password from the emailed link and signs out other devices', async () => {
    const user = await registerAdult(app);
    const token = await requestToken(user.email.toUpperCase());
    expect(fakeMail(app).sent[0]).toMatchObject({
      to: user.email,
      subject: 'Alege o parolă nouă',
    });

    const res = await reset(token).expect(200);
    expect(res.body.me.user.email).toBe(user.email);
    expect(res.headers['set-cookie']?.[0]).toContain('wh_refresh=');

    await http().post('/api/auth/refresh').set('Cookie', user.cookies).expect(401);
    await login(user.email, user.password).expect(401);
    await login(user.email, 'parola-noua-1').expect(200);
  });

  it('accepts each link once, and none of the others after a reset', async () => {
    const { email } = await registerAdult(app);
    const first = await requestToken(email);
    const second = await requestToken(email);
    await reset(second).expect(200);
    for (const token of [first, second, 'made-up']) {
      const res = await reset(token, 'alta-parola-2').expect(400);
      expect(res.body.message).toBe('RESET_LINK_INVALID');
    }
    await login(email, 'parola-noua-1').expect(200);
  });

  it('lets only one of two simultaneous requests use a link', async () => {
    const { email } = await registerAdult(app);
    const token = await requestToken(email);
    const statuses = await Promise.all([
      reset(token, 'parola-noua-1').then((r) => r.status),
      reset(token, 'parola-noua-2').then((r) => r.status),
    ]);
    expect(statuses.sort()).toEqual([200, 400]);
  });

  it('refuses an expired link and a short password', async () => {
    const { email, password } = await registerAdult(app);
    const token = await requestToken(email);
    const short = await reset(token, 'scurt').expect(400);
    expect(short.body.message).toEqual(['newPassword: v.passwordLength']);

    await app
      .get(PrismaService)
      .passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await reset(token).expect(400);
    await login(email, password).expect(200);
  });

  it('forgets the links when the password is changed in settings', async () => {
    const user = await registerAdult(app);
    const token = await requestToken(user.email);
    await http()
      .post('/api/auth/password')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ currentPassword: user.password, newPassword: 'parola-noua-1' })
      .expect(200);
    await reset(token, 'alta-parola-2').expect(400);
  });

  it('answers the same for an unknown address, and sends nothing', async () => {
    await registerAdult(app);
    await forgot('nimeni@example.com').expect(204);
    // A known address asked for afterwards is the only one that gets an email.
    const { email } = await registerAdult(app, { locale: 'en' });
    await requestToken(email);
    expect(fakeMail(app).sent.map((m) => m.to)).toEqual([email]);
    expect(fakeMail(app).sent[0]!.subject).toBe('Choose a new password');
  });

  it('sends at most three working links per account', async () => {
    const { email } = await registerAdult(app);
    for (let i = 0; i < 3; i++) await requestToken(email);
    await forgot(email).expect(204);
    const other = await registerAdult(app);
    await requestToken(other.email);
    expect(fakeMail(app).sent.filter((m) => m.to === email)).toHaveLength(3);
  });

  it('does not count links whose email failed, and says when email is off', async () => {
    const { email } = await registerAdult(app);
    const mail = fakeMail(app);
    mail.failing = true;
    for (let i = 1; i <= 3; i++) {
      await forgot(email).expect(204);
      await vi.waitFor(() => expect(mail.attempts).toBe(i));
    }
    await vi.waitFor(async () =>
      expect(await app.get(PrismaService).passwordResetToken.count()).toBe(0),
    );
    mail.failing = false;
    await requestToken(email);

    mail.enabled = false;
    const res = await forgot(email).expect(503);
    expect(res.body.message).toBe('EMAIL_UNAVAILABLE');
  });
});
