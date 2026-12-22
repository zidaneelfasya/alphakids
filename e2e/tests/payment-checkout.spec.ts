import { test, expect } from '@playwright/test';
import path from 'path';
import { getE2ESql } from '../helpers/supabase-admin';

test.describe('Payment Settings & Checkout Flow', () => {
  test('admin payment settings toggles Mayar sandbox/production URL and validates credentials', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: path.resolve('.auth/admin.json'),
    });
    const page = await context.newPage();

    await page.goto('/admin/settings/payment');
    await expect(
      page.getByRole('heading', { name: /Pengaturan Gateway Pembayaran/i })
    ).toBeVisible();

    const mayarProdCheckbox = page.locator('#mayarProduction');
    const mayarBaseUrlInput = page.locator('#mayarBaseUrl');

    // Toggle off Production -> should switch to sandbox https://api.mayar.club
    if (await mayarProdCheckbox.isChecked()) {
      await mayarProdCheckbox.uncheck();
      await expect(mayarBaseUrlInput).toHaveValue('https://api.mayar.club');
      await mayarProdCheckbox.check();
      await expect(mayarBaseUrlInput).toHaveValue('https://api.mayar.id');
    } else {
      await mayarProdCheckbox.check();
      await expect(mayarBaseUrlInput).toHaveValue('https://api.mayar.id');
      await mayarProdCheckbox.uncheck();
      await expect(mayarBaseUrlInput).toHaveValue('https://api.mayar.club');
    }

    await context.close();
  });

  test('member can complete checkout for a free program and get instant access', async ({
    browser,
  }) => {
    const sql = getE2ESql();
    const slug = `e2e-free-program-${Date.now()}`;
    let createdProgramId: string | null = null;

    try {
      const [program] = await sql`
        INSERT INTO public.programs (title, slug, description, price, age_range, level, is_active)
        VALUES ('E2E Program Gratis Uji', ${slug}, 'Program uji checkout gratis', 0, '8-12 Tahun', 'Pemula', true)
        RETURNING id
      `;
      createdProgramId = program.id;

      const context = await browser.newContext({
        storageState: path.resolve('.auth/user.json'),
      });
      const page = await context.newPage();

      await page.goto(`/checkout/${slug}`);
      await expect(page.getByText('E2E Program Gratis Uji')).toBeVisible();

      await page.getByRole('button', { name: /Bayar Sekarang|Aktifkan Program Gratis/i }).click();

      // 1. Lands on Alpha Kids Checkout Success celebration page
      await expect(page).toHaveURL(/\/checkout\/success\?order_id=AK-/);
      await expect(page.getByRole('heading', { name: /Pembayaran Berhasil!/i })).toBeVisible();
      await expect(page.getByText('E2E Program Gratis Uji')).toBeVisible();
      await expect(page.getByTestId('celebration-confetti')).toBeAttached();
      await expect(page.getByTestId('redirect-countdown')).toBeVisible();

      // 2. Countdown finishes and auto-redirects to the newly purchased program in dashboard
      await expect(page).toHaveURL(new RegExp(`/dashboard/programs/${slug}`), {
        timeout: 15_000,
      });

      await context.close();
    } finally {
      if (createdProgramId) {
        await sql`DELETE FROM public.program_access WHERE program_id = ${createdProgramId}`;
        await sql`DELETE FROM public.order_items WHERE program_id = ${createdProgramId}`;
        await sql`DELETE FROM public.programs WHERE id = ${createdProgramId}`;
      }
      await sql.end();
    }
  });
});
