import { expect, test } from '@playwright/test';
import { addChild, resetLink, signUp, uniqueEmail } from './helpers';

test('a parent registers, signs out and signs back in', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Numele tău').fill('Ana');
  const email = uniqueEmail();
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

test('a parent who forgot the password chooses a new one from the email', async ({
  page,
  browser,
}) => {
  const { email } = await signUp(page);

  const guestContext = await browser.newContext();
  const guest = await guestContext.newPage();
  await guest.goto('/login');
  await guest.getByRole('link', { name: 'Ai uitat parola?' }).click();
  // The sign-in page has an email field too, so wait for the next page.
  await expect(guest.getByRole('heading', { name: 'Resetează parola' })).toBeVisible();
  await guest.getByLabel('Email').fill(email);
  await guest.getByRole('button', { name: 'Trimite linkul' }).click();
  await expect(guest.getByRole('heading', { name: 'Verifică-ți emailul' })).toBeVisible();
  await guestContext.close();

  // The link opens on the device where the parent is still signed in.
  const link = await resetLink(page.request, email);
  await page.goto(link);
  await page.getByLabel('Parola nouă').fill('scurt');
  await page.getByRole('button', { name: 'Salvează parola' }).click();
  await expect(page.getByText('Parola are cel puțin 8 caractere.')).toBeVisible();
  await page.getByLabel('Parola nouă').fill('parola-noua-1');
  await page.getByRole('button', { name: 'Salvează parola' }).click();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();

  await page.getByRole('button', { name: 'Ieși din cont' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Parolă').fill('parola-noua-1');
  await page.getByRole('button', { name: 'Intră', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();

  // The same link a second time.
  await page.goto('about:blank');
  await page.goto(link);
  await page.getByLabel('Parola nouă').fill('parola-noua-2');
  await page.getByRole('button', { name: 'Salvează parola' }).click();
  await expect(page.getByRole('heading', { name: 'Linkul nu mai e valabil' })).toBeVisible();
});

test('the privacy policy opens without an account, in both languages', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Confidențialitate' }).click();
  await expect(page.getByRole('heading', { name: 'Politica de confidențialitate' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'contact@bordeianu.md' })).toBeVisible();
  await page.getByRole('button', { name: /English/ }).click();
  await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the app' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('reading the policy while signing up keeps the form', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Numele tău').fill('Ana');
  const opened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'politica de confidențialitate' }).click();
  const policy = await opened;
  await expect(
    policy.getByRole('heading', { name: 'Politica de confidențialitate' }),
  ).toBeVisible();
  await expect(page.getByLabel('Numele tău')).toHaveValue('Ana');
});

test('a parent can send feedback from the settings, a child cannot', async ({ page, browser }) => {
  const parent = await signUp(page);
  const alex = await addChild(page.request, parent.token, 'Alex', '1234');
  await page.goto('/settings');
  await expect(page.getByRole('link', { name: 'Trimite o părere' })).toHaveAttribute(
    'href',
    /^mailto:contact@bordeianu\.md\?subject=/,
  );
  await page.getByRole('link', { name: 'Politica de confidențialitate' }).click();
  await expect(page.getByRole('heading', { name: 'Politica de confidențialitate' })).toBeVisible();
  await page.getByRole('link', { name: 'Înapoi la aplicație' }).click();
  await expect(page.getByRole('heading', { name: 'Azi' })).toBeVisible();

  const childContext = await browser.newContext();
  await childContext.request.post('/api/auth/child/login', {
    data: { familyCode: parent.familyCode, childId: alex.id, pin: '1234' },
  });
  const child = await childContext.newPage();
  await child.goto('/settings');
  await expect(child.getByRole('heading', { name: 'Setări' })).toBeVisible();
  await expect(child.getByRole('link', { name: 'Trimite o părere' })).toHaveCount(0);
  await childContext.close();
});

test('the guide opens without an account and leads to one', async ({ page }) => {
  await page.goto('/guide');
  await expect(page.getByRole('heading', { name: 'Ghid pentru familii' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(9);
  await page.getByRole('button', { name: /English/ }).click();
  await expect(page.getByRole('heading', { name: 'Guide for families' })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByRole('link', { name: 'Guide' }).click();
  await expect(page.getByRole('heading', { name: 'Guide for families' })).toBeVisible();
});
