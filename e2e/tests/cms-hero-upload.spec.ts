import { test, expect } from '@playwright/test';
import path from 'path';
import { getE2ESql } from '../helpers/supabase-admin';

test.describe('CMS Hero Photo Upload & Landing Page Reflection', () => {
  test.use({ storageState: path.resolve('.auth/admin.json') });

  test('admin can upload a new Hero photo (even named hero1.png) and see it on /', async ({
    page,
  }) => {
    const sql = getE2ESql();
    const [originalRow] = await sql`
      SELECT content FROM public.cms_sections WHERE section_key = 'hero' LIMIT 1
    `;

    try {
      await page.goto('/admin/cms');
      await expect(page.getByRole('heading', { name: /Kelola Konten Halaman Depan/i })).toBeVisible();

      // Upload hero1.png into the first CmsImageUpload (Foto Sisi Kiri)
      const heroFileInput = page.locator('input[type="file"]').first();
      const uploadResponsePromise = page.waitForResponse(
        (res) => res.url().includes('/api/admin/upload') && res.request().method() === 'POST'
      );

      await heroFileInput.setInputFiles(path.resolve('e2e/assets/hero1.png'));
      const uploadRes = await uploadResponsePromise;
      expect(uploadRes.status()).toBe(200);

      const uploadBody = (await uploadRes.json()) as { success: boolean; url: string };
      expect(uploadBody.success).toBe(true);
      expect(uploadBody.url).toContain('supabase.co/storage/v1/object/public/cms/');

      // Save CMS Hero section
      await page.getByRole('button', { name: /Simpan Perubahan/i }).first().click();
      await expect(page.getByText(/berhasil disimpan/i)).toBeVisible();

      // Verify on live landing page (/) that the uploaded URL is NOT overridden to /assets/img/hero_1.webp
      await page.goto('/');
      const heroImg = page.locator('img[alt="Siswa Alpha Kids"]').first();
      await expect(heroImg).toBeVisible();
      const renderedSrc = (await heroImg.getAttribute('src')) || '';
      expect(renderedSrc).not.toContain('/assets/img/hero_1.webp');
      expect(decodeURIComponent(renderedSrc)).toContain('hero1.png');

      await expect
        .poll(
          () => heroImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
          { message: 'Expected uploaded Hero image to load with naturalWidth > 0' }
        )
        .toBe(true);
    } finally {
      if (originalRow?.content) {
        await sql`
          UPDATE public.cms_sections
          SET content = ${originalRow.content}, updated_at = NOW()
          WHERE section_key = 'hero'
        `;
      }
      await sql.end();
    }
  });
});
