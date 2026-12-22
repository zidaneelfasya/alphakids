'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { getDicebearMoodsAvatar } from '@/lib/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleSignInButton } from '@/components/auth/google-signin-button';

function SignUpFormContent() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/dashboard';

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      toast.error('Mohon masukkan nama lengkap Anda.');
      return;
    }

    if (!email.trim()) {
      toast.error('Mohon masukkan alamat email yang valid.');
      return;
    }

    if (password.length < 6) {
      toast.error('Kata sandi harus minimal 6 karakter.');
      return;
    }

    if (password !== repeatPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok. Silakan cek kembali.');
      return;
    }

    const supabase = createClient();
    setIsLoading(true);

    try {
      const safeNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dashboard';
      const redirectUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const randomAvatarSeed = `${fullName.trim() || email}-${Math.random().toString(36).slice(2, 8)}`;
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            avatar_url: getDicebearMoodsAvatar(randomAvatarSeed),
          },
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        toast.error(error.message || 'Terjadi kesalahan saat mendaftar.');
        return;
      }

      toast.success('Pendaftaran akun berhasil! Silakan periksa email Anda.');
      router.push('/auth/sign-up-success');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kendala jaringan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Google Sign-In Button (GIS Direct Domain Branding + OAuth Fallback) */}
      <GoogleSignInButton mode="signup" nextUrl={nextUrl} disabled={isLoading} />

      {/* 2. Divider */}
      <div className="relative flex items-center justify-center text-xs py-1">
        <span className="w-full border-t border-slate-200/80 dark:border-slate-800" />
        <span className="bg-white dark:bg-slate-900 px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          atau email
        </span>
        <span className="w-full border-t border-slate-200/80 dark:border-slate-800" />
      </div>

      {/* 3. Registration Form */}
      <form onSubmit={handleSignUp} className="flex flex-col gap-3.5">
        {/* Full Name Field */}
        <div className="space-y-1.5">
          <Label htmlFor="fullName" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Nama Lengkap Anda / Orang Tua
          </Label>
          <Input
            id="fullName"
            type="text"
            placeholder="contoh: Sarah Amelia"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-11 rounded-2xl border-slate-200/90 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-[#21b1db] text-xs sm:text-sm"
          />
        </div>

        {/* Email Field */}
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Alamat Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="nama@email.com"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-2xl border-slate-200/90 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-[#21b1db] text-xs sm:text-sm"
          />
        </div>

        {/* Password & Confirm Password (Grid on Tablet/Desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kata Sandi
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 6 karakter"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 pr-10 rounded-2xl border-slate-200/90 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-[#21b1db] text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="repeat-password" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ulangi Sandi
            </Label>
            <div className="relative">
              <Input
                id="repeat-password"
                type={showRepeatPassword ? 'text' : 'password'}
                placeholder="Ketik ulang sandi"
                required
                autoComplete="new-password"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                className="h-11 pr-10 rounded-2xl border-slate-200/90 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-[#21b1db] text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowRepeatPassword(!showRepeatPassword)}
                aria-label={showRepeatPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
              >
                {showRepeatPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* 4. Signature Alpha Kids Primary Pill Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="group inline-flex items-center justify-between w-full pl-6 pr-2 py-2 mt-2 rounded-full bg-[#ef599a] hover:bg-[#df488a] text-white font-semibold text-xs sm:text-sm shadow-xl shadow-[#ef599a]/25 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <span>{isLoading ? 'Mendaftarkan Akun...' : 'Daftar Akun Alpha Kids'}</span>
          <span className="size-9 rounded-full bg-white text-[#ef599a] flex items-center justify-center shrink-0 shadow-md transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5">
            {isLoading ? (
              <Loader2 className="size-4 animate-spin text-[#ef599a]" />
            ) : (
              <ArrowRight className="size-4 stroke-[2.5]" />
            )}
          </span>
        </button>
      </form>

      {/* 5. Switch to Login Link */}
      <div className="text-center pt-2 text-xs text-slate-500 dark:text-slate-400">
        Sudah memiliki akun terdaftar?{' '}
        <Link
          href="/auth/login"
          className="font-semibold text-[#21b1db] hover:text-[#1da0c7] hover:underline"
        >
          Masuk Sekarang
        </Link>
      </div>
    </div>
  );
}

export function SignUpForm() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12 text-slate-400 text-xs">
          <Loader2 className="size-5 animate-spin mr-2 text-[#21b1db]" />
          <span>Memuat formulir pendaftaran...</span>
        </div>
      }
    >
      <SignUpFormContent />
    </Suspense>
  );
}
