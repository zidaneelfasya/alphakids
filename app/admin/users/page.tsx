import { requireAdmin } from '@/lib/auth/guards';
import { db, profiles, programAccess } from '@/lib/db';
import { createAdminClient } from '@/lib/supabase/admin';
import { getDicebearMoodsAvatar } from '@/lib/avatar';
import { desc, sql } from 'drizzle-orm';
import { UsersManager, AdminUserItem } from '@/components/admin/users-manager';

export const dynamic = 'force-dynamic';

/**
 * Ensures any newly registered auth.users accounts are reflected in public.profiles
 * even if the user has not completed their first login or email verification yet.
 */
async function syncMissingAuthUsersToProfiles() {
  try {
    const supabaseAdmin = createAdminClient();
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });

    if (error || !data?.users?.length) {
      return;
    }

    const existingRows = await db
      .select({ id: profiles.id, email: profiles.email })
      .from(profiles);
    const existingMap = new Map(existingRows.map((r) => [r.id, r.email]));

    for (const authUser of data.users) {
      const hasProfile = existingMap.has(authUser.id);
      const existingEmail = existingMap.get(authUser.id);

      if (!hasProfile) {
        const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
        const fullName =
          (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
          (typeof meta.name === 'string' && meta.name.trim()) ||
          authUser.email?.split('@')[0] ||
          'Peserta Alpha Kids';
        const avatarUrl =
          (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
          (typeof meta.picture === 'string' && meta.picture.trim()) ||
          getDicebearMoodsAvatar(fullName || authUser.email || authUser.id);

        await db
          .insert(profiles)
          .values({
            id: authUser.id,
            fullName,
            email: authUser.email || null,
            avatarUrl,
            role: 'user',
            createdAt: authUser.created_at ? new Date(authUser.created_at) : new Date(),
          })
          .onConflictDoNothing();
      } else if (authUser.email && !existingEmail) {
        await db
          .update(profiles)
          .set({ email: authUser.email, updatedAt: new Date() })
          .where(sql`${profiles.id} = ${authUser.id}`);
      }
    }
  } catch (err) {
    console.warn('[AdminUsersPage] Skipping auth.users sync:', err);
  }
}

export default async function AdminUsersPage() {
  const { user } = await requireAdmin('/admin/users');

  await syncMissingAuthUsersToProfiles();

  // Fetch all profiles and count of active enrollments
  const allUsers = await db
    .select({
      id: profiles.id,
      fullName: profiles.fullName,
      email: profiles.email,
      role: profiles.role,
      createdAt: profiles.createdAt,
      enrollmentCount: sql<number>`count(${programAccess.id})::int`,
    })
    .from(profiles)
    .leftJoin(
      programAccess,
      sql`${profiles.id} = ${programAccess.userId} AND ${programAccess.status} = 'active'`
    )
    .groupBy(profiles.id)
    .orderBy(desc(profiles.createdAt));

  const formattedUsers: AdminUserItem[] = allUsers.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role as 'admin' | 'user',
    createdAt: u.createdAt,
    enrollmentCount: u.enrollmentCount || 0,
  }));

  return (
    <div className="max-w-5xl mx-auto">
      <UsersManager users={formattedUsers} currentUserId={user.id} />
    </div>
  );
}
