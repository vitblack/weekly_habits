import { expect, test } from '@playwright/test';
import { addChild, addHabit, signUp } from './helpers';

test('a habit from a template, ticked on Today in one tap', async ({ page }) => {
  await signUp(page, { accountType: 'PERSONAL' });
  await page.goto('/habits');
  await page.getByRole('link', { name: /Îmi fac patul/ }).click();
  await expect(page.getByRole('heading', { name: 'Deprindere nouă' })).toBeVisible();
  await expect(page.getByLabel('Titlu')).toHaveValue('Îmi fac patul');
  await page.getByRole('button', { name: 'Creează' }).click();
  await expect(page).toHaveURL(/\/habits$/);

  await page.goto('/today');
  const card = page.getByRole('button', { name: /^Îmi fac patul:/ });
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/Totul e gata pentru azi/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: /^Îmi fac patul:/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('marking a habit as formed takes one click and can be undone', async ({ page }) => {
  const parent = await signUp(page);
  const alex = await addChild(page.request, parent.token, 'Alex', '1234');
  await addHabit(page.request, parent.token, { title: 'Citesc', assigneeIds: [alex.id] });

  await page.goto('/habits');
  await page.getByRole('button', { name: 'Marchează „Citesc” ca formată' }).click();
  await expect(page.getByText('Felicitări! „Citesc” e acum o deprindere formată.')).toBeVisible();
  await expect(page.getByRole('tab', { name: /Formate/ })).toContainText('1');

  await page.getByRole('button', { name: 'Anulează' }).click();
  await expect(page.getByRole('tab', { name: /Active/ })).toContainText('1');
});

test('the week grid ticks a day for a child', async ({ page }) => {
  const parent = await signUp(page);
  const alex = await addChild(page.request, parent.token, 'Alex', '1234');
  await addHabit(page.request, parent.token, { title: 'Mă spăl pe dinți', assigneeIds: [alex.id] });

  await page.goto('/week');
  await page.getByRole('button', { name: 'Alex' }).click();
  const today = page
    .getByRole('button', { name: /^Mă spăl pe dinți, / })
    .and(page.locator(':not([disabled])'));
  const cell = today.last();
  await cell.click();
  await expect(cell).toHaveAttribute('aria-pressed', 'true');
});

test('the printed week downloads as a PDF', async ({ page }) => {
  const parent = await signUp(page);
  const alex = await addChild(page.request, parent.token, 'Alex', '1234');
  await addHabit(page.request, parent.token, { title: 'Îmi fac patul', assigneeIds: [alex.id] });

  await page.goto('/print');
  await expect(page.locator('.page')).toHaveCount(1);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^calendar-\d{4}-S\d{2}\.pdf$/);
});
