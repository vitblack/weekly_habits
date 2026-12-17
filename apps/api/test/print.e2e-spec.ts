import type { INestApplication } from '@nestjs/common';
import { addDays, todayInTimeZone } from '@weekly-habits/shared';
import request from 'supertest';
import { createTestApp, registerAdult, resetDb } from './support/app.js';

const today = () => todayInTimeZone('Europe/Chisinau');
const binary = (res: request.Response, done: (err: Error | null, body: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (c: Buffer) => chunks.push(c));
  res.on('end', () => done(null, Buffer.concat(chunks)));
};

describe('Printed calendar PDF (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  it('renders one A4 landscape page per profile', async () => {
    const parent = await registerAdult(app);
    const me = (
      await http()
        .post('/api/family/children')
        .set(auth(parent.accessToken))
        .send({ name: 'Alex', pin: '1234' })
    ).body;
    const alex = me.profiles[1];
    await http()
      .post('/api/habits')
      .set(auth(parent.accessToken))
      .send({
        title: 'Îmi fac patul',
        kind: 'DAILY',
        startDate: addDays(today(), -7),
        assigneeIds: [parent.me.user.id, alex.id],
      })
      .expect(201);

    const res = await http()
      .get('/api/print/pdf')
      .query({ week: today(), profileIds: `${parent.me.user.id},${alex.id}`, filled: 'true' })
      .set(auth(parent.accessToken))
      .buffer(true)
      .parse(binary)
      .expect(200);

    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="calendar-\d{4}-S\d{2}\.pdf"$/,
    );
    const pdf = res.body as Buffer;
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    const text = pdf.toString('latin1');
    expect(text.match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
    // A4 landscape: 842 × 595 points.
    const [, width, height] = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)\s*\]/.exec(text) ?? [];
    expect(Number(width)).toBeCloseTo(842, 0);
    expect(Number(height)).toBeCloseTo(595, 0);
  }, 30_000);

  it("refuses another family's profile", async () => {
    const parent = await registerAdult(app);
    const stranger = await registerAdult(app);
    await http()
      .get('/api/print/pdf')
      .query({ week: today(), profileIds: stranger.me.user.id })
      .set(auth(parent.accessToken))
      .expect(403);
  });
});
