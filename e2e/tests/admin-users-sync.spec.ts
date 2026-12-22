import { test, expect } from '@playwright/test';
import path from 'path';
import { getE2ESupabaseAdmin, getE2ESql } from '../helpers/supabase-admin';

test.describe('Admin Users Sync on New Account Registration', () => {
  test.use({ storageState: path.resolve('.auth/admin.json') });

  test('newly registered user appears immediately in /admin/users with name and email', async ({
    page,
  }) => {
    const supabase = getE2ESupabaseAdmin();
    const sql = getE2ESql();
    const uniqueSuffix = Date.now();
    const newEmail = `qa-new-signup-${uniqueSuffix}@alphakids.test`;
    const newName = `QA Pendaftar Baru ${uniqueSuffix}`;
    let createdUserId: string | null = null;

    try {
      // Simulate a brand-new user registration in Supabase Auth (trigger + admin page sync)
      const { data, error } = await supabase.auth.admin.createUser({
        email: newEmail,
        password: `SignupTest!${uniqueSuffix}`,
        email_confirm: false,
        user_metadata: { full_name: newName },
      });
      expect(error).toBeNull();
      expect(data.user).toBeTruthy();
      createdUserId = data.user!.id;

      // Admin visits /admin/users and searches by email
      await page.goto('/admin/users');
      await expect(page.getByRole('heading', { name: /Kelola Pengguna/i })).toBeVisible();

      const searchInput = page.getByPlaceholder(/Cari pengguna berdasarkan nama atau email/i);
      await searchInput.fill(newEmail);

      await expect(page.getByText(newName)).toBeVisible();
      await expect(page.getByText(newEmail)).toBeVisible();
    } finally {
      if (createdUserId) {
        await sql`DELETE FROM public.profiles WHERE id = ${createdUserId}`;
        await supabase.auth.admin.deleteUser(createdUserId).catch(() => {});
      }
      await sql.end();
    }
  });
});
