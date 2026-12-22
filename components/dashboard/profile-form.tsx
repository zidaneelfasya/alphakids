'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { updateUserProfileAction } from '@/lib/actions/profile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { User, Mail, Phone, Loader2, Camera, Shuffle, Upload } from 'lucide-react';

interface ProfileFormProps {
  initialData: {
    fullName: string;
    email: string | null;
    phone: string | null;
    role: string;
    avatarUrl: string;
  };
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB

export function ProfileForm({ initialData }: ProfileFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(initialData.fullName || '');
  const [phone, setPhone] = useState(initialData.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(initialData.avatarUrl);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isResettingAvatar, setIsResettingAvatar] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isCustomUploadedAvatar = avatarUrl.includes('/storage/v1/object/public/avatars/');

  const broadcastProfileUpdate = (detail: { avatarUrl?: string; fullName?: string }) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('alphakids:profile-updated', { detail }));
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Format foto tidak didukung. Gunakan PNG, JPG, atau WEBP.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Ukuran foto melebihi batas maksimal 2 MB.');
      e.target.value = '';
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      });

      const raw = await res.text();
      let data: { success?: boolean; url?: string; message?: string; error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(`Gagal memproses respons server (${res.status}).`);
      }

      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || 'Gagal mengunggah foto profil.');
      }

      setAvatarUrl(data.url);
      broadcastProfileUpdate({ avatarUrl: data.url });
      toast.success(data.message || 'Foto profil berhasil diperbarui.');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunggah foto profil.');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const executeResetToCharacter = async () => {
    setIsResettingAvatar(true);
    try {
      const res = await fetch('/api/profile/avatar', { method: 'DELETE' });
      const data = (await res.json()) as {
        success?: boolean;
        url?: string;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || 'Gagal mengganti karakter avatar.');
      }

      setAvatarUrl(data.url);
      broadcastProfileUpdate({ avatarUrl: data.url });
      toast.success(data.message || 'Foto profil diganti ke karakter random.');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengganti karakter avatar.');
    } finally {
      setIsResettingAvatar(false);
      setConfirmResetOpen(false);
    }
  };

  const handleRandomizeClick = () => {
    if (isCustomUploadedAvatar) {
      setConfirmResetOpen(true);
    } else {
      executeResetToCharacter();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Nama lengkap wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedName = fullName.trim();
      const res = await updateUserProfileAction({
        fullName: trimmedName,
        phone: phone.trim() || undefined,
      });

      if (res.success) {
        broadcastProfileUpdate({ fullName: trimmedName });
        toast.success(res.message);
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui profil');
    } finally {
      setIsSubmitting(false);
    }
  };

  const avatarBusy = isUploadingAvatar || isResettingAvatar;

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm max-w-xl space-y-6">
        {/* Profile Photo Section */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="relative shrink-0">
            <button
              type="button"
              disabled={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Ubah foto profil"
              className="group relative size-20 rounded-full ring-4 ring-[#E8F8FA] dark:ring-cyan-950/80 border-2 border-[#21b1db] overflow-hidden bg-[#E8F8FA] cursor-pointer focus-visible:outline-hidden focus-visible:ring-[#21b1db]"
            >
              <Image
                src={avatarUrl}
                alt={fullName || 'Foto Profil'}
                fill
                sizes="80px"
                className="object-cover"
                unoptimized
              />
              <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/45 transition-colors flex items-center justify-center">
                {avatarBusy ? (
                  <Loader2 className="size-5 text-white animate-spin" />
                ) : (
                  <Camera className="size-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarFileChange}
              aria-label="Pilih berkas foto profil"
              className="hidden"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Foto Profil
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                PNG, JPG, atau WEBP (maksimal 2 MB).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#21b1db] hover:text-[#21b1db] cursor-pointer"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="size-3.5 animate-spin mr-1.5" />
                ) : (
                  <Upload className="size-3.5 mr-1.5" />
                )}
                Unggah Foto
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={avatarBusy}
                onClick={handleRandomizeClick}
                className="h-8 px-3 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {isResettingAvatar ? (
                  <Loader2 className="size-3.5 animate-spin mr-1.5" />
                ) : (
                  <Shuffle className="size-3.5 mr-1.5" />
                )}
                Acak Karakter
              </Button>
            </div>
          </div>
        </div>

        {/* Account Details Form */}
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div className="space-y-1.5">
            <Label htmlFor="profName" className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Nama Lengkap / Nama Anak
            </Label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="profName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Muhammad Zidane"
                className="pl-9 text-xs rounded-xl"
                required
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Nama ini akan dicantumkan pada sertifikat dan grup kelas.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profEmail" className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Alamat Email
            </Label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="profEmail"
                value={initialData.email || '-'}
                disabled
                className="pl-9 text-xs bg-slate-50 dark:bg-slate-800 text-slate-500 font-mono rounded-xl"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Email terhubung dengan sistem autentikasi dan tidak dapat diubah dari formulir ini.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profPhone" className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Nomor WhatsApp / Telepon
            </Label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="profPhone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className="pl-9 text-xs font-mono rounded-xl"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              Digunakan oleh tim instruktur untuk koordinasi kelas dan konfirmasi darurat.
            </span>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Status Akun:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full text-[10px]">
                {initialData.role}
              </span>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#21b1db] hover:bg-[#1da0c7] text-white font-semibold text-xs rounded-full shadow-md shadow-[#21b1db]/20 px-5 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal when replacing custom uploaded photo with random character */}
      <AlertDialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">
              Ganti Foto ke Karakter Random?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500">
              Foto profil custom Anda saat ini akan dihapus dan diganti dengan avatar karakter random Alpha Kids.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResettingAvatar} className="rounded-xl text-xs">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeResetToCharacter}
              disabled={isResettingAvatar}
              className="bg-[#21b1db] hover:bg-[#1da0c7] text-white rounded-xl text-xs font-semibold"
            >
              {isResettingAvatar ? <Loader2 className="size-3.5 animate-spin mr-1.5" /> : null}
              Ya, Ganti Karakter
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
