import type { ConfigService } from '@nestjs/config';
import { validateEnv, type Env } from '../config/env.js';
import { ResendMailSender } from './mail-sender.js';

const base = {
  DATABASE_URL: 'postgresql://localhost/test',
  JWT_ACCESS_SECRET: 'a-secret-that-is-long-enough-for-validation',
};
const mail = { to: 'ana@example.com', subject: 'Salut', text: 'text', html: '<p>html</p>' };

function sender(raw: Record<string, string>) {
  const env = validateEnv({ ...base, ...raw });
  return new ResendMailSender({
    get: (key: keyof Env) => env[key],
  } as unknown as ConfigService<Env, true>);
}

describe('ResendMailSender', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const configured = {
    NODE_ENV: 'production',
    RESEND_API_KEY: 're_test',
    MAIL_FROM: 'Deprinderi <no-reply@example.com>',
  };

  it('posts the email to Resend', async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"1"}'));
    await sender(configured).send(mail);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe('https://api.resend.com/emails');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer re_test' });
    expect(JSON.parse(init?.body as string)).toEqual({
      from: 'Deprinderi <no-reply@example.com>',
      to: ['ana@example.com'],
      subject: 'Salut',
      text: 'text',
      html: '<p>html</p>',
    });
  });

  it('rejects when Resend refuses the email', async () => {
    fetchMock.mockResolvedValue(new Response('domain is not verified', { status: 403 }));
    await expect(sender(configured).send(mail)).rejects.toThrow('403: domain is not verified');
  });

  it('is off in production without a key, and only logs in development', async () => {
    const off = sender({ NODE_ENV: 'production' });
    expect(off.enabled).toBe(false);
    await expect(off.send(mail)).rejects.toThrow();

    const dev = sender({ NODE_ENV: 'development' });
    expect(dev.enabled).toBe(true);
    await dev.send(mail);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('needs a sender address together with the key', () => {
    expect(() => sender({ RESEND_API_KEY: 're_test' })).toThrow('MAIL_FROM');
  });
});
