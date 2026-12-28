import { expect, test } from '@playwright/test';
import { addChild, addHabit, inviteLink, signUp, uniqueEmail } from './helpers';

test('a parent invites the other one, who signs up from the link', async ({ page, browser }) => {
  const ana = await signUp(page, { name: 'Ana' });
  const alex = await addChild(page.request, ana.token, 'Alex', '1234');
  await addHabit(page.request, ana.token, { title: 'Îmi fac patul', assigneeIds: [alex.id] });
  await addHabit(page.request, ana.token, { title: 'Doar a Anei', assigneeIds: [ana.userId] });
  await addHabit(page.request, ana.token, {
    title: 'Citim împreună',
    assigneeIds: [ana.userId, alex.id],
  });

  await page.goto('/family');
  await page.getByRole('button', { name: 'Creează linkul de invitație' }).click();
  const link = await page.getByLabel('Linkul de invitație').inputValue();
  expect(link).toContain('/join#token=');

  const danContext = await browser.newContext();
  const dan = await danContext.newPage();
  await dan.goto(link);
  await expect(dan.getByRole('heading', { name: 'Invitație de la Ana' })).toBeVisible();
  await dan.getByRole('link', { name: 'Creează un cont' }).click();
  // The kind of account is not asked: the family is the one they were invited to.
  await expect(dan.getByLabel('Numele tău')).toBeVisible();
  await expect(dan.getByText('Pentru cine este contul?')).toHaveCount(0);
  await dan.getByLabel('Numele tău').fill('Dan');
  await dan.getByLabel('Email').fill(uniqueEmail());
  await dan.getByLabel('Parolă').fill('parola-sigura');
  await dan.getByRole('button', { name: 'Creează contul' }).click();
  await dan.getByRole('button', { name: 'Acceptă invitația' }).click();
  await expect(dan.getByRole('heading', { name: 'Familia Ana' })).toBeVisible();
  await expect(dan.getByText('Alex', { exact: true })).toBeVisible();

  // The child's habits are his to follow too; Ana's own are not, and the one she shares with
  // the child is hers to change.
  await dan.goto('/habits');
  await expect(dan.getByRole('link', { name: /Îmi fac patul/ })).toBeVisible();
  await expect(dan.getByText('Doar a Anei')).toHaveCount(0);
  await expect(dan.getByText('Comună cu Ana.')).toBeVisible();
  await expect(dan.getByRole('link', { name: /Citim împreună/ })).toHaveCount(0);

  // The link worked once.
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Invitația nu mai e valabilă' })).toBeVisible();

  // Ana sees Dan, and can remove him.
  await page.goto('/family');
  await page.getByRole('button', { name: 'Scoate din familie: Dan' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Scoate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Creează linkul de invitație' })).toBeVisible();
  await dan.goto('/family');
  await expect(dan.getByRole('heading', { name: 'Contul meu' })).toBeVisible();
  await danContext.close();
});

test('someone with an account signs in from the invitation and accepts it', async ({
  page,
  browser,
}) => {
  const ana = await signUp(page, { name: 'Ana' });
  await addChild(page.request, ana.token, 'Alex', '1234');
  const link = await inviteLink(page.request, ana.token);

  // The one who made the link cannot use it.
  await page.goto(link);
  await expect(page.getByText('Faci deja parte din această familie.')).toBeVisible();

  const danContext = await browser.newContext();
  const dan = await danContext.newPage();
  const account = await signUp(dan, { name: 'Dan' });
  await danContext.clearCookies();
  await dan.goto(link);
  await dan.getByRole('link', { name: 'Am deja cont' }).click();
  await dan.getByLabel('Email').fill(account.email);
  await dan.getByLabel('Parolă').fill(account.password);
  await dan.getByRole('button', { name: 'Intră', exact: true }).click();
  await expect(dan.getByText('Familia ta de acum nu are copii')).toBeVisible();
  await dan.getByRole('button', { name: 'Acceptă invitația' }).click();
  await expect(dan.getByRole('heading', { name: 'Familia Ana' })).toBeVisible();

  // Either parent can leave; the children stay with the other.
  await dan.getByRole('button', { name: 'Ieși din familie' }).click();
  await expect(dan.getByRole('dialog')).toContainText('rămân la Ana');
  await dan.getByRole('dialog').getByRole('button', { name: 'Ieși', exact: true }).click();
  await expect(dan.getByRole('heading', { name: 'Contul meu' })).toBeVisible();
  await danContext.close();
});

test('a child signed in on the device is not taken for a parent', async ({ page, browser }) => {
  const ana = await signUp(page, { name: 'Ana' });
  const alex = await addChild(page.request, ana.token, 'Alex', '1234');
  const link = await inviteLink(page.request, ana.token);
  const childContext = await browser.newContext();
  await childContext.request.post('/api/auth/child/login', {
    data: { familyCode: ana.familyCode, childId: alex.id, pin: '1234' },
  });
  const child = await childContext.newPage();
  await child.goto(link);
  await expect(child.getByText('e conectat un copil')).toBeVisible();
  await child.getByRole('button', { name: 'Folosește alt cont' }).click();
  await expect(child.getByRole('link', { name: 'Creează un cont' })).toBeVisible();
  await childContext.close();
});
