import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { getE2ESupabaseAdmin, getE2ESql } from './helpers/supabase-admin';

const AUTH_DIR = path.resolve('.auth');
const ACCOUNTS_FILE = path.join(AUTH_DIR, 'e2e-accounts.json');

setup('provision isolated E2E admin and member sessions', async ({ browser }) => {
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  const supabase = getE2ESupabaseAdmin();
  const sql = getE2ESql();
  const suffix = Date.now();
  const password = `AlphaKidsE2E!${suffix}`;

  const adminEmail = `e2e-admin-${suffix}@alphakids.test`;
  const userEmail = `e2e-member-${suffix}@alphakids.test`;

  const { data: adminCreated, error: adminErr } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'E2E QA Admin' },
  });
  if (adminErr || !adminCreated.user) {
    throw new Error(`Failed to create E2E admin: ${adminErr?.message}`);
  }

  const { data: userCreated, error: userErr } = await supabase.auth.admin.createUser({
    email: userEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'E2E QA Member' },
  });
  if (userErr || !userCreated.user) {
    throw new Error(`Failed to create E2E member: ${userErr?.message}`);
  }

  // Ensure admin role in public.profiles
  await sql`
    INSERT INTO public.profiles (id, full_name, email, role)
    VALUES (${adminCreated.user.id}, 'E2E QA Admin', ${adminEmail}, 'admin')
    ON CONFLICT (id) DO UPDATE SET role = 'admin', email = ${adminEmail}, full_name = 'E2E QA Admin'
  `;
  await sql`
    INSERT INTO public.profiles (id, full_name, email, role)
    VALUES (${userCreated.user.id}, 'E2E QA Member', ${userEmail}, 'user')
    ON CONFLICT (id) DO UPDATE SET role = 'user', email = ${userEmail}, full_name = 'E2E QA Member'
  `;
  await sql.end();

  fs.writeFileSync(
    ACCOUNTS_FILE,
    JSON.stringify(
      {
        adminId: adminCreated.user.id,
        adminEmail,
        userId: userCreated.user.id,
        userEmail,
      },
      null,
      2
    )
  );

  // Sign in as Admin and save storageState
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto('/auth/login', { waitUntil: 'networkidle' });
  await adminPage.getByLabel('Alamat Email').fill(adminEmail);
  await adminPage.getByLabel('Kata Sandi', { exact: true }).fill(password);
  await adminPage.getByRole('button', { name: /Masuk ke Alpha Kids/i }).click();
  await expect(adminPage).toHaveURL(/\/dashboard/);
  await adminContext.storageState({ path: path.join(AUTH_DIR, 'admin.json') });
  await adminContext.close();

  // Sign in as Member and save storageState
  const userContext = await browser.newContext();
  const userPage = await userContext.newPage();
  await userPage.goto('/auth/login', { waitUntil: 'networkidle' });
  await userPage.getByLabel('Alamat Email').fill(userEmail);
  await userPage.getByLabel('Kata Sandi', { exact: true }).fill(password);
  await userPage.getByRole('button', { name: /Masuk ke Alpha Kids/i }).click();
  await expect(userPage).toHaveURL(/\/dashboard/);
  await userContext.storageState({ path: path.join(AUTH_DIR, 'user.json') });
  await userContext.close();
});
