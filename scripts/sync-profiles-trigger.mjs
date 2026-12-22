import fs from 'fs';
import path from 'path';
import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

let connectionString = process.env.DATABASE_URL || '';
if (!connectionString) {
  console.error('DATABASE_URL is missing in .env.local');
  process.exit(1);
}

connectionString = connectionString.replace(/:([^@:]*)@/, (m, p) => {
  const fixed = p.replace(/%(?![0-9A-Fa-f]{2})/g, '%25');
  return `:${fixed}@`;
});

const sql = postgres(connectionString, { prepare: false });

async function main() {
  const migrationPath = path.resolve('supabase/migrations/00002_sync_profiles_trigger.sql');
  const query = fs.readFileSync(migrationPath, 'utf8');
  console.log('Applying 00002_sync_profiles_trigger.sql...');
  await sql.unsafe(query);
  const [{ count }] = await sql`SELECT count(*)::int AS count FROM public.profiles`;
  console.log(`Profiles sync trigger installed and backfilled. Total profiles: ${count}`);
  await sql.end();
}

main().catch((err) => {
  console.error('Failed to apply profiles sync migration:', err);
  process.exit(1);
});
