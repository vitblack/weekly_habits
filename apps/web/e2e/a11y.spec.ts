import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addChild, addHabit, authed, inviteLink, signUp } from './helpers';

/** WCAG 2.1 AA checks; serious and critical problems fail the test. */
async function expectAccessible(page: Page, name: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const problems = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
  expect.soft(problems, `${name}: ${problems.join('\n')}`).toEqual([]);
}

for (const path of [
  '/login',
  '/register',
  '/child',
  '/forgot-password',
  '/reset-password',
  '/reset-password#token=x',
  '/join#token=x',
  '/privacy',
  '/guide',
]) {
  test(`${path} before sign-in`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await expectAccessible(page, path);
  });
}

for (const path of [
  '/today',
  '/week',
  '/stats',
  '/habits',
  '/habits/new',
  '/family',
  '/settings',
]) {
  test(`${path} of a family account`, async ({ page }) => {
    const parent = await signUp(page);
    const alex = await addChild(page.request, parent.token, 'Alex', '1234');
    await addHabit(page.request, parent.token, { title: 'Îmi fac patul', assigneeIds: [alex.id] });
    await page.goto(path);
    await page.getByRole('heading', { level: 1 }).waitFor();
    // Let the data load before scanning.
    await page.waitForLoadState('networkidle');
    await expectAccessible(page, path);
  });
}

test('an invitation, and a family with two parents', async ({ page, browser }) => {
  const ana = await signUp(page);
  const link = await inviteLink(page.request, ana.token);

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await other.goto(link);
  await other.getByRole('link', { name: 'Creează un cont' }).waitFor();
  await expectAccessible(other, '/join signed out');
  const dan = await signUp(other, { name: 'Dan', accountType: 'PERSONAL' });
  await other.reload();
  await other.getByRole('button', { name: 'Acceptă invitația' }).waitFor();
  await expectAccessible(other, '/join signed in');

  const token = new URLSearchParams(new URL(link).hash.slice(1)).get('token');
  await other.request.post('/api/family/join', { headers: authed(dan.token), data: { token } });
  await otherContext.close();

  await page.goto('/family');
  await page.getByRole('button', { name: 'Scoate din familie: Dan' }).click();
  await page.getByRole('dialog').waitFor();
  await expectAccessible(page, '/family with two parents');
});
