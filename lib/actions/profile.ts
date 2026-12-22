'use server';

import { db, profiles } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { assertAuthMutation } from '@/lib/auth/guards';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function updateUserProfileAction(data: {
  fullName: string;
  phone?: string;
}) {
  const { user } = await assertAuthMutation();

  const trimmedName = data.fullName.trim();
  if (!trimmedName) {
    throw new Error('Nama lengkap tidak boleh kosong');
  }

  await db
    .update(profiles)
    .set({
      fullName: trimmedName,
      phone: data.phone?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, user.id));

  // Sync full_name to Supabase Auth user_metadata so sidebars reflect the change immediately
  try {
    const supabase = await createClient();
    await supabase.auth.updateUser({
      data: { full_name: trimmedName },
    });
  } catch (metaErr) {
    console.warn('[updateUserProfileAction] Failed to sync auth metadata:', metaErr);
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  revalidatePath('/admin');

  return {
    success: true,
    message: 'Profil berhasil diperbarui',
  };
}
