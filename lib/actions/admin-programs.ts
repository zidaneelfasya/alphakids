'use server';

import { db, programs } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { assertAdminMutation } from '@/lib/auth/guards';
import { revalidatePath } from 'next/cache';

export interface ProgramInput {
  title: string;
  slug: string;
  categoryId?: string | null;
  description?: string;
  price: number;
  ageRange?: string;
  level?: string;
  coverImage?: string;
  isActive?: boolean;
}

export async function createProgramAction(data: ProgramInput) {
  await assertAdminMutation();

  try {
    const [program] = await db
      .insert(programs)
      .values({
        title: data.title.trim(),
        slug: data.slug.trim().toLowerCase(),
        categoryId: data.categoryId || null,
        description: data.description?.trim() || null,
        price: Math.max(0, Math.round(data.price)),
        ageRange: data.ageRange?.trim() || null,
        level: data.level?.trim() || null,
        coverImage: data.coverImage?.trim() || null,
        isActive: data.isActive !== undefined ? data.isActive : true,
      })
      .returning();

    revalidatePath('/');
    revalidatePath('/admin/programs');
    revalidatePath('/programs');
    return { success: true, message: 'Program berhasil dibuat', program };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('programs_slug_unique') || msg.includes('duplicate key')) {
      throw new Error('Slug program sudah digunakan. Silakan gunakan slug lain.');
    }
    throw err;
  }
}

export async function updateProgramAction(id: string, data: Partial<ProgramInput>) {
  await assertAdminMutation();

  await db
    .update(programs)
    .set({
      ...(data.title && { title: data.title.trim() }),
      ...(data.slug && { slug: data.slug.trim().toLowerCase() }),
      ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
      ...(data.description !== undefined && { description: data.description.trim() || null }),
      ...(data.price !== undefined && { price: Math.max(0, Math.round(data.price)) }),
      ...(data.ageRange !== undefined && { ageRange: data.ageRange.trim() || null }),
      ...(data.level !== undefined && { level: data.level.trim() || null }),
      ...(data.coverImage !== undefined && { coverImage: data.coverImage.trim() || null }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      updatedAt: new Date(),
    })
    .where(eq(programs.id, id));

  revalidatePath('/');
  revalidatePath('/admin/programs');
  revalidatePath(`/admin/programs/${id}`);
  revalidatePath('/programs');
  revalidatePath('/programs/[slug]', 'page');
  return { success: true, message: 'Program berhasil diperbarui' };
}

export async function deleteProgramAction(id: string) {
  await assertAdminMutation();

  try {
    await db.delete(programs).where(eq(programs.id, id));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('foreign key') || msg.includes('order_items')) {
      throw new Error(
        'Program tidak dapat dihapus karena sudah memiliki riwayat transaksi. Nonaktifkan program sebagai gantinya.'
      );
    }
    throw err;
  }

  revalidatePath('/');
  revalidatePath('/admin/programs');
  revalidatePath('/programs');
  return { success: true, message: 'Program berhasil dihapus' };
}
