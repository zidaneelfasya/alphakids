import { requireAuth } from '@/lib/auth/guards';
import { db, profiles } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { ProfileForm } from '@/components/dashboard/profile-form';
import { resolveUserAvatar } from '@/lib/avatar';

export const dynamic = 'force-dynamic';

export default async function DashboardProfilePage() {
  const { user } = await requireAuth('/dashboard/profile');

  const [currentProfile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id));

  const userName = currentProfile?.fullName || user.email?.split('@')[0] || 'Peserta';
  const userAvatar = resolveUserAvatar(
    currentProfile?.avatarUrl || (user.user_metadata?.avatar_url as string | undefined),
    user.id || user.email || userName
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold font-sans text-slate-900 dark:text-white">
          Pengaturan Profil Akun
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Kelola foto profil, data diri, dan kontak orang tua untuk komunikasi kelas belajar si kecil.
        </p>
      </div>

      <ProfileForm
        initialData={{
          fullName: currentProfile?.fullName || '',
          email: currentProfile?.email || user.email || null,
          phone: currentProfile?.phone || null,
          role: currentProfile?.role || 'user',
          avatarUrl: userAvatar,
        }}
      />
    </div>
  );
}
