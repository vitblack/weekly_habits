import { expect, test } from '@playwright/test';
import { addChild, signUp } from './helpers';

test('a parent registers, signs out and signs back in', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Numele tău').fill('Ana');
  const email = `e2e-ui-${Date.now()}@example.com`;
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Parolă').fill('parola-sigura');
  await page.getByRole('button', { name: 'Creează contul' }).click();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();

  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Parolă').fill('greșită');
  await page.getByRole('button', { name: 'Intră', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Email sau parolă greșită');
  await page.getByLabel('Parolă').fill('parola-sigura');
  await page.getByRole('button', { name: 'Intră', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();
});

test('a child signs in with the family code and a PIN', async ({ page, browser }) => {
  const parent = await signUp(page);
  await addChild(page.request, parent.token, 'Alex', '1234');

  const childContext = await browser.newContext();
  const child = await childContext.newPage();
  await child.goto('/child');
  await child.getByLabel('Codul familiei').fill(parent.familyCode!);
  await child.getByRole('button', { name: 'Mai departe' }).click();
  // The only child is picked automatically.
  await expect(child.getByRole('heading', { name: 'Bună, Alex!' })).toBeVisible();
  for (const digit of '9999') await child.getByRole('button', { name: digit, exact: true }).click();
  await child.getByRole('button', { name: 'Intră' }).click();
  await expect(child.getByRole('alert')).toContainText('PIN greșit');
  await child.keyboard.type('1234');
  await child.keyboard.press('Enter');
  await expect(child.getByRole('heading', { name: 'Azi' })).toBeVisible();
  // Children see only their own screens.
  await expect(child.getByRole('link', { name: 'Deprinderi' })).toHaveCount(0);
  await childContext.close();
});

test('the interface switches to English', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: /English/ }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Invalid email.')).toBeVisible();
  await page.getByRole('button', { name: /Română/ }).click();
  await expect(page.getByRole('heading', { name: 'Bine ai revenit' })).toBeVisible();
});
