import { test, expect } from '@playwright/test';
import path from 'path';
import { getE2ESql } from '../helpers/supabase-admin';

test.describe('Custom Profile Photo Upload & Sync', () => {
  test('admin1@gmail.com can upload custom profile photo and see it across profile, dashboard, admin, and DB', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // 1. Login as admin1@gmail.com
    await page.goto('/auth/login', { waitUntil: 'networkidle' });
    await page.getByLabel('Alamat Email').fill('admin1@gmail.com');
    await page.getByLabel('Kata Sandi', { exact: true }).fill('admin123');
    await page.getByRole('button', { name: /Masuk ke Alpha Kids/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Navigate to /dashboard/profile
    await page.goto('/dashboard/profile', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: /Pengaturan Profil Akun/i })
    ).toBeVisible();

    // 3. Negative validation: non-image file is rejected with HTTP 400
    const invalidRes = await page.request.post('/api/profile/avatar', {
      multipart: {
        file: {
          name: 'malicious.svg',
          mimeType: 'image/svg+xml',
          buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
        },
      },
    });
    expect(invalidRes.status()).toBe(400);

    // 4. Upload real custom portrait photo via UI file picker
    const uploadResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/profile/avatar') && res.request().method() === 'POST'
    );

    await page
      .getByLabel('Pilih berkas foto profil')
      .setInputFiles(path.resolve('public/assets/img/orang1.webp'));

    const uploadRes = await uploadResponsePromise;
    expect(uploadRes.status()).toBe(200);

    const uploadBody = (await uploadRes.json()) as { success: boolean; url: string };
    expect(uploadBody.success).toBe(true);
    expect(uploadBody.url).toContain('/storage/v1/object/public/avatars/');

    await expect(page.getByText(/Foto profil berhasil diperbarui/i)).toBeVisible();

    // 5. Verify profile page avatar displays the uploaded image and loads cleanly
    const profileAvatarImg = page
      .getByRole('button', { name: /Ubah foto profil/i })
      .locator('img');
    await expect(profileAvatarImg).toHaveAttribute('src', uploadBody.url);
    await expect
      .poll(() =>
        profileAvatarImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)
      )
      .toBe(true);

    // 6. Verify /dashboard hero avatar & sidebar reflect the new custom photo
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    const dashboardHeroImg = page.locator(`img[src="${uploadBody.url}"]`).first();
    await expect(dashboardHeroImg).toBeVisible();
    await expect
      .poll(() =>
        dashboardHeroImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)
      )
      .toBe(true);

    // 7. Verify /admin sidebar reflects the new custom photo
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page.locator(`img[src="${uploadBody.url}"]`).first()).toBeVisible();

    // 8. Verify persistence in public.profiles database
    const sql = getE2ESql();
    const [row] = await sql`
      SELECT avatar_url FROM public.profiles WHERE email = 'admin1@gmail.com' LIMIT 1
    `;
    await sql.end();
    expect(row?.avatar_url).toBe(uploadBody.url);

    await context.close();
  });

  test('member can upload custom avatar and reset back to random character', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: path.resolve('.auth/user.json'),
    });
    const page = await context.newPage();

    await page.goto('/dashboard/profile', { waitUntil: 'networkidle' });

    const uploadResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/profile/avatar') && res.request().method() === 'POST'
    );
    await page
      .getByLabel('Pilih berkas foto profil')
      .setInputFiles(path.resolve('public/assets/img/orang2.webp'));
    const uploadRes = await uploadResPromise;
    expect(uploadRes.status()).toBe(200);

    // Click "Acak Karakter" -> confirmation AlertDialog opens because custom photo is active
    await page.getByRole('button', { name: /Acak Karakter/i }).click();
    await expect(page.getByText(/Ganti Foto ke Karakter Random/i)).toBeVisible();

    const deleteResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/profile/avatar') && res.request().method() === 'DELETE'
    );
    await page.getByRole('button', { name: /Ya, Ganti Karakter/i }).click();
    const deleteRes = await deleteResPromise;
    expect(deleteRes.status()).toBe(200);

    const deleteBody = (await deleteRes.json()) as { success: boolean; url: string };
    expect(deleteBody.success).toBe(true);
    expect(deleteBody.url).toContain('https://api.dicebear.com/9.x/');

    await context.close();
  });
});
