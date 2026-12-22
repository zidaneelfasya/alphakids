import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, profiles } from '@/lib/db';
import { assertAuthMutation } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRandomCharacterAvatar } from '@/lib/avatar';

const AVATARS_BUCKET = 'avatars';
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

function extractAvatarStoragePath(avatarUrl: string | null | undefined, userId: string): string | null {
  if (!avatarUrl) return null;
  const marker = `/storage/v1/object/public/${AVATARS_BUCKET}/`;
  const idx = avatarUrl.indexOf(marker);
  if (idx === -1) return null;
  const storagePath = decodeURIComponent(avatarUrl.slice(idx + marker.length).split('?')[0]);
  // Strictly ensure we only ever delete files inside the authenticated user's own folder
  if (!storagePath.startsWith(`${userId}/`)) return null;
  return storagePath;
}

async function ensureAvatarsBucket(supabaseAdmin: ReturnType<typeof createAdminClient>) {
  const { data: bucketInfo } = await supabaseAdmin.storage.getBucket(AVATARS_BUCKET);
  if (!bucketInfo) {
    await supabaseAdmin.storage.createBucket(AVATARS_BUCKET, {
      public: true,
      fileSizeLimit: MAX_FILE_SIZE,
      allowedMimeTypes: ALLOWED_MIME_TYPES,
    });
  }
}

async function persistAvatarUrl(
  supabaseAdmin: ReturnType<typeof createAdminClient>,
  userId: string,
  existingMeta: Record<string, unknown>,
  newAvatarUrl: string
) {
  await db
    .update(profiles)
    .set({
      avatarUrl: newAvatarUrl,
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, userId));

  const { error: metaError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...existingMeta,
      avatar_url: newAvatarUrl,
    },
  });

  if (metaError) {
    console.warn('[Avatar API] Failed to sync auth user_metadata:', metaError.message);
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/profile');
  revalidatePath('/admin');
}

export async function POST(request: NextRequest) {
  try {
    const { user, profile } = await assertAuthMutation();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada berkas foto yang dipilih.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Format foto tidak didukung. Harap gunakan PNG, JPG, atau WEBP.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `Ukuran foto (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal 2 MB.`,
        },
        { status: 400 }
      );
    }

    const extMap: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
    };
    const ext = extMap[file.type] || 'png';
    const objectPath = `${user.id}/avatar-${Date.now()}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const supabaseAdmin = createAdminClient();
    await ensureAvatarsBucket(supabaseAdmin);

    const { error: uploadError } = await supabaseAdmin.storage
      .from(AVATARS_BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error('[Avatar API] Upload failed:', uploadError);
      return NextResponse.json(
        { success: false, error: `Gagal mengunggah foto: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from(AVATARS_BUCKET)
      .getPublicUrl(objectPath);

    const newAvatarUrl = publicUrlData.publicUrl;

    // Clean up previous custom avatar file (if any) inside this user's own folder
    const previousUrl =
      profile?.avatar_url || (user.user_metadata?.avatar_url as string | undefined);
    const oldPath = extractAvatarStoragePath(previousUrl, user.id);
    if (oldPath && oldPath !== objectPath) {
      await supabaseAdmin.storage.from(AVATARS_BUCKET).remove([oldPath]).catch(() => {});
    }

    await persistAvatarUrl(
      supabaseAdmin,
      user.id,
      (user.user_metadata || {}) as Record<string, unknown>,
      newAvatarUrl
    );

    return NextResponse.json({
      success: true,
      url: newAvatarUrl,
      message: 'Foto profil berhasil diperbarui.',
    });
  } catch (error: unknown) {
    console.error('[Avatar API] POST error:', error);
    const message =
      error instanceof Error ? error.message : 'Terjadi kesalahan saat mengunggah foto profil.';
    const status = message.includes('Unauthorized') ? 401 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}

export async function DELETE() {
  try {
    const { user, profile } = await assertAuthMutation();
    const supabaseAdmin = createAdminClient();

    const previousUrl =
      profile?.avatar_url || (user.user_metadata?.avatar_url as string | undefined);
    const oldPath = extractAvatarStoragePath(previousUrl, user.id);
    if (oldPath) {
      await supabaseAdmin.storage.from(AVATARS_BUCKET).remove([oldPath]).catch(() => {});
    }

    const newCharacterAvatar = getRandomCharacterAvatar(`${user.id}-${Date.now()}`);

    await persistAvatarUrl(
      supabaseAdmin,
      user.id,
      (user.user_metadata || {}) as Record<string, unknown>,
      newCharacterAvatar
    );

    return NextResponse.json({
      success: true,
      url: newCharacterAvatar,
      message: 'Foto profil diganti ke karakter random baru.',
    });
  } catch (error: unknown) {
    console.error('[Avatar API] DELETE error:', error);
    const message =
      error instanceof Error ? error.message : 'Gagal mengatur ulang foto profil.';
    const status = message.includes('Unauthorized') ? 401 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
