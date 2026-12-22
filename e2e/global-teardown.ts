import { test as teardown } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { getE2ESupabaseAdmin, getE2ESql } from './helpers/supabase-admin';

const ACCOUNTS_FILE = path.resolve('.auth/e2e-accounts.json');

teardown('cleanup isolated E2E accounts', async () => {
  if (!fs.existsSync(ACCOUNTS_FILE)) return;

  const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) as {
    adminId?: string;
    userId?: string;
  };

  const supabase = getE2ESupabaseAdmin();
  const sql = getE2ESql();

  for (const id of [accounts.adminId, accounts.userId]) {
    if (!id) continue;
    await sql`DELETE FROM public.profiles WHERE id = ${id}`;
    await supabase.auth.admin.deleteUser(id).catch(() => {});
  }

  await sql.end();
  fs.rmSync(ACCOUNTS_FILE, { force: true });
});
