import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

export function getE2ESupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function getE2ESql() {
  let connectionString = process.env.DATABASE_URL || '';
  if (!connectionString) {
    throw new Error('Missing DATABASE_URL in .env.local');
  }
  connectionString = connectionString.replace(/:([^@:]*)@/, (_m, p) => {
    const fixed = p.replace(/%(?![0-9A-Fa-f]{2})/g, '%25');
    return `:${fixed}@`;
  });
  return postgres(connectionString, { prepare: false });
}
