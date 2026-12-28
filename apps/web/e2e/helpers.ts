import { expect, type APIRequestContext, type Page } from '@playwright/test';

let counter = 0;

/** An address no other test uses, even one that runs at the same moment in another worker. */
export const uniqueEmail = () => `e2e-${Date.now()}-${process.pid}-${++counter}@example.com`;

export interface Account {
  email: string;
  password: string;
  token: string;
  userId: string;
  familyCode: string | null;
}

/** Registers through the API; the page's browser context gets the session cookie. */
export async function signUp(
  page: Page,
  options: { name?: string; accountType?: 'FAMILY' | 'PERSONAL'; locale?: 'ro' | 'en' } = {},
): Promise<Account> {
  const email = uniqueEmail();
  const password = 'parola-sigura';
  const res = await page.request.post('/api/auth/register', {
    data: {
      name: options.name ?? 'Ana',
      email,
      password,
      accountType: options.accountType ?? 'FAMILY',
      timezone: 'Europe/Chisinau',
      locale: options.locale ?? 'ro',
    },
  });
  if (!res.ok()) throw new Error(`register failed: ${res.status()}`);
  const body = await res.json();
  return {
    email,
    password,
    token: body.accessToken,
    userId: body.me.user.id,
    familyCode: body.me.family?.code ?? null,
  };
}

export const authed = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function addChild(
  request: APIRequestContext,
  token: string,
  name: string,
  pin: string,
) {
  const res = await request.post('/api/family/children', {
    headers: authed(token),
    data: { name, pin },
  });
  const me = await res.json();
  return me.profiles.find((p: { name: string }) => p.name === name) as { id: string };
}

export async function addHabit(
  request: APIRequestContext,
  token: string,
  data: { title: string; assigneeIds: string[]; kind?: string; startDate?: string },
) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Chisinau' }).format(
    new Date(),
  );
  const res = await request.post('/api/habits', {
    headers: authed(token),
    data: { kind: 'DAILY', startDate: today, ...data },
  });
  if (!res.ok()) throw new Error(`habit failed: ${res.status()}`);
  return (await res.json()) as { id: string };
}

/** A parent's link for the family's other parent. */
export async function inviteLink(request: APIRequestContext, token: string): Promise<string> {
  const res = await request.post('/api/family/invite', { headers: authed(token) });
  if (!res.ok()) throw new Error(`invite failed: ${res.status()}`);
  return ((await res.json()) as { url: string }).url;
}

/** The newest link for a new password that was emailed to an address. */
export async function resetLink(request: APIRequestContext, email: string): Promise<string> {
  let text = '';
  await expect
    .poll(async () => {
      const res = await request.get(`${process.env.E2E_MAIL_URL}/emails`);
      const emails = (await res.json()) as { to: string[]; text: string }[];
      text = emails.findLast((mail) => mail.to.includes(email))?.text ?? '';
      return text;
    })
    .toContain('/reset-password#token=');
  return /http\S+/.exec(text)![0];
}
