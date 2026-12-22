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

connectionString = connectionString.replace(/:([^@:]*)@/, (_m, p) => {
  const fixed = p.replace(/%(?![0-9A-Fa-f]{2})/g, '%25');
  return `:${fixed}@`;
});

const sql = postgres(connectionString, { prepare: false });

async function main() {
  const migrationPath = path.resolve('supabase/migrations/00003_avatars_storage_bucket.sql');
  const query = fs.readFileSync(migrationPath, 'utf8');
  console.log('Applying 00003_avatars_storage_bucket.sql...');
  await sql.unsafe(query);
  const [bucket] = await sql`
    SELECT id, public, file_size_limit, allowed_mime_types
    FROM storage.buckets
    WHERE id = 'avatars'
  `;
  console.log('Verified avatars bucket:', JSON.stringify(bucket));
  await sql.end();
}

main().catch((err) => {
  console.error('Failed to setup avatars storage bucket:', err);
  process.exit(1);
});
