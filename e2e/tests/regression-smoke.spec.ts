import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Regression Smoke Tests (Public & Dashboard)', () => {
  test('public pages render without uncaught runtime errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const route of ['/', '/programs', '/blog', '/bantuan']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
    }

    expect(errors, `Uncaught page errors: ${errors.join('; ')}`).toEqual([]);
  });

  test('/protected redirects cleanly to /dashboard for authenticated user', async ({ browser }) => {
    const context = await browser.newContext({
      storageState: path.resolve('.auth/user.json'),
    });
    const page = await context.newPage();

    await page.goto('/protected');
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/dashboard/transactions');
    await expect(page.getByRole('heading', { name: /Riwayat Transaksi/i })).toBeVisible();

    await page.goto('/dashboard/certificates');
    await expect(page.getByRole('heading', { name: /Sertifikat/i }).first()).toBeVisible();

    await context.close();
  });
});
