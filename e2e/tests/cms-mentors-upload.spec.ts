import { test, expect } from '@playwright/test';
import path from 'path';
import { getE2ESql } from '../helpers/supabase-admin';

test.describe('CMS Section 4 Mentor Utama Photo Upload', () => {
  test.use({ storageState: path.resolve('.auth/admin.json') });

  test('all 4 mentor upload controls are visible (unclipped) and uploading updates /#mentor', async ({
    page,
  }) => {
    const sql = getE2ESql();
    const [originalRow] = await sql`
      SELECT content FROM public.cms_sections WHERE section_key = 'mentors' LIMIT 1
    `;

    try {
      await page.goto('/admin/cms');
      await page.getByRole('tab', { name: /Kakak Mentor/i }).click();
      await expect(page.getByText(/Profil 4 Mentor Utama/i)).toBeVisible();

      // Verify all 4 mentor upload triggers ("Ganti Gambar" or "Pilih Berkas") are visible & unclipped
      const mentorsPanel = page.getByRole('tabpanel', { name: /Kakak Mentor/i });
      const mentorUploadButtons = mentorsPanel.getByRole('button', {
        name: /Ganti Gambar|Pilih Berkas/i,
      });
      await expect(mentorUploadButtons).toHaveCount(4);

      for (let i = 0; i < 4; i++) {
        const btn = mentorUploadButtons.nth(i);
        await expect(btn).toBeVisible();
        const box = await btn.boundingBox();
        expect(box, `Mentor ${i + 1} upload button should have valid bounding box`).toBeTruthy();
        expect(box!.width).toBeGreaterThan(40);
        expect(box!.height).toBeGreaterThan(20);
      }

      // Upload new photo for Mentor 4 (the 4th file input in the mentors tab panel)
      const mentor4FileInput = mentorsPanel.locator('input[type="file"]').nth(3);

      const uploadResponsePromise = page.waitForResponse(
        (res) => res.url().includes('/api/admin/upload') && res.request().method() === 'POST'
      );
      await mentor4FileInput.setInputFiles(path.resolve('e2e/assets/mentor-test.png'));
      const uploadRes = await uploadResponsePromise;
      expect(uploadRes.status()).toBe(200);

      const uploadBody = (await uploadRes.json()) as { success: boolean; url: string };
      expect(uploadBody.success).toBe(true);
      expect(uploadBody.url).toContain('mentor-test.png');

      // Save Mentors CMS section
      await mentorsPanel.getByRole('button', { name: /Simpan Perubahan/i }).click();
      await expect(page.getByText(/berhasil disimpan/i)).toBeVisible();

      // Verify updated Mentor 4 photo renders on /#mentor
      await page.goto('/#mentor');
      const mentorSection = page.locator('#mentor');
      await mentorSection.scrollIntoViewIfNeeded();
      const mentorImgs = mentorSection.locator('img');
      await expect(mentorImgs.nth(3)).toBeVisible();
      const mentor4Src = (await mentorImgs.nth(3).getAttribute('src')) || '';
      expect(decodeURIComponent(mentor4Src)).toContain('mentor-test.png');
    } finally {
      if (originalRow?.content) {
        await sql`
          UPDATE public.cms_sections
          SET content = ${originalRow.content}, updated_at = NOW()
          WHERE section_key = 'mentors'
        `;
      }
      await sql.end();
    }
  });
});
