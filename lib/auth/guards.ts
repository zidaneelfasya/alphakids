import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Database } from '@/types/database';
import { db, profiles } from '@/lib/db';
import { eq } from 'drizzle-orm';
import type { User } from '@supabase/supabase-js';
import { sanitizeRedirectPath } from './redirect';
import { getDicebearMoodsAvatar } from '@/lib/avatar';

type Profile = Database['public']['Tables']['profiles']['Row'] & {
  email?: string | null;
};

/**
 * Ensures a public.profiles row exists and has its email synchronized for a Supabase Auth user.
 * Never overwrites an existing user's role.
 */
export async function ensureProfileForAuthUser(user: User): Promise<Profile | null> {
  const metadata = (user.user_metadata || {}) as Record<string, unknown>;
  const fullName =
    (typeof metadata.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata.name === 'string' && metadata.name.trim()) ||
    user.email?.split('@')[0] ||
    'Peserta Alpha Kids';

  const avatarUrl =
    (typeof metadata.avatar_url === 'string' && metadata.avatar_url.trim()) ||
    (typeof metadata.picture === 'string' && metadata.picture.trim()) ||
    getDicebearMoodsAvatar(fullName || user.email || user.id);

  const [existing] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (existing) {
    // Backfill email or avatar if missing without touching role or customized full_name
    const needsEmailUpdate = Boolean(user.email && existing.email !== user.email);
    const needsAvatarUpdate = Boolean(!existing.avatarUrl && avatarUrl);

    if (needsEmailUpdate || needsAvatarUpdate) {
      const [updated] = await db
        .update(profiles)
        .set({
          email: user.email || existing.email,
          avatarUrl: existing.avatarUrl || avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, user.id))
        .returning();

      if (updated) {
        return {
          id: updated.id,
          full_name: updated.fullName,
          email: updated.email,
          avatar_url: updated.avatarUrl,
          phone: updated.phone,
          role: updated.role,
          created_at: updated.createdAt.toISOString(),
          updated_at: updated.updatedAt.toISOString(),
        };
      }
    }

    return {
      id: existing.id,
      full_name: existing.fullName,
      email: existing.email,
      avatar_url: existing.avatarUrl,
      phone: existing.phone,
      role: existing.role,
      created_at: existing.createdAt.toISOString(),
      updated_at: existing.updatedAt.toISOString(),
    };
  }

  const [inserted] = await db
    .insert(profiles)
    .values({
      id: user.id,
      fullName,
      email: user.email || null,
      avatarUrl,
      role: 'user',
    })
    .onConflictDoNothing()
    .returning();

  const row =
    inserted ||
    (await db.select().from(profiles).where(eq(profiles.id, user.id)).limit(1))[0];

  if (!row) return null;

  return {
    id: row.id,
    full_name: row.fullName,
    email: row.email,
    avatar_url: row.avatarUrl,
    phone: row.phone,
    role: row.role,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile) {
    // Ensure email is synced if missing on existing profile
    const typedProfile = profile as Profile;
    if (user.email && !typedProfile.email) {
      try {
        const synced = await ensureProfileForAuthUser(user);
        if (synced) {
          return { user, profile: synced };
        }
      } catch (syncErr) {
        console.warn('[getCurrentUser] Failed to backfill profile email:', syncErr);
      }
    }
    return {
      user,
      profile: typedProfile,
    };
  }

  // Fallback: auto-create missing profile row for newly registered / OAuth users
  try {
    const ensured = await ensureProfileForAuthUser(user);
    return {
      user,
      profile: ensured,
    };
  } catch (err) {
    console.error('[getCurrentUser] Failed to ensure profile row:', err);
    return {
      user,
      profile: null,
    };
  }
}

/**
 * Requires an authenticated user. Redirects unauthenticated visitors to /auth/login
 * with an optional safe `next` return path.
 */
export async function requireAuth(returnTo?: string) {
  const current = await getCurrentUser();

  if (!current || !current.user) {
    if (returnTo && returnTo !== '/auth/login') {
      const safeNext = sanitizeRedirectPath(returnTo, '/dashboard');
      redirect(`/auth/login?next=${encodeURIComponent(safeNext)}`);
    }
    redirect('/auth/login');
  }

  return current;
}

/**
 * Requires an authenticated admin user.
 * - Unauthenticated users are redirected to /auth/login?next=<returnTo>.
 * - Authenticated non-admin users are ALWAYS redirected to /dashboard (prevents infinite loops).
 */
export async function requireAdmin(returnTo: string = '/admin') {
  const current = await requireAuth(returnTo);

  if (current.profile?.role !== 'admin') {
    redirect('/dashboard');
  }

  return current;
}

/**
 * Server Action / API mutation guard. Throws Error instead of redirecting.
 */
export async function assertAdminMutation() {
  const current = await getCurrentUser();

  if (!current || !current.user) {
    throw new Error('Unauthorized: Anda harus login untuk melakukan aksi ini.');
  }

  if (current.profile?.role !== 'admin') {
    throw new Error('Forbidden: Anda tidak memiliki akses administrator.');
  }

  return current;
}

export async function assertAuthMutation() {
  const current = await getCurrentUser();

  if (!current || !current.user) {
    throw new Error('Unauthorized: Anda harus login untuk melakukan aksi ini.');
  }

  return current;
}
