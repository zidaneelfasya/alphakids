'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleSignInButton } from '@/components/auth/google-signin-button';

function LoginFormContent() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next') || searchParams.get('redirect') || '/dashboard';
  const nextUrl = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Mohon isi alamat email dan kata sandi Anda.');
      return;
    }

    const supabase = createClient();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error('Email atau kata sandi tidak sesuai. Silakan periksa kembali.');
        } else {
          toast.error(error.message || 'Terjadi kesalahan saat masuk.');
        }
        return;
      }

      toast.success('Berhasil masuk! Mengalihkan ke dashboard...');
      router.push(nextUrl);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kendala jaringan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Google Sign-In Button (GIS Direct Domain Branding + OAuth Fallback) */}
      <GoogleSignInButton mode="login" nextUrl={nextUrl} disabled={isLoading} />

      {/* 2. Elegant Divider */}
      <div className="relative flex items-center justify-center text-xs py-1">
        <span className="w-full border-t border-slate-200/80 dark:border-slate-800" />
        <span className="bg-white dark:bg-slate-900 px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          atau email
        </span>
        <span className="w-full border-t border-slate-200/80 dark:border-slate-800" />
      </div>

      {/* 3. Credentials Form */}
      <form onSubmit={handleLogin} className="flex flex-col gap-4">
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

        {/* Password Field with Toggle Eye */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kata Sandi
            </Label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-semibold text-[#21b1db] hover:text-[#1da0c7] hover:underline"
            >
              Lupa kata sandi?
            </Link>
          </div>

          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 pr-11 rounded-2xl border-slate-200/90 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 focus-visible:ring-[#21b1db] text-xs sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {/* 4. Signature Alpha Kids Primary Pill Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="group inline-flex items-center justify-between w-full pl-6 pr-2 py-2 mt-2 rounded-full bg-[#ef599a] hover:bg-[#df488a] text-white font-semibold text-xs sm:text-sm shadow-xl shadow-[#ef599a]/25 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <span>{isLoading ? 'Sedang Memverifikasi...' : 'Masuk ke Alpha Kids'}</span>
          <span className="size-9 rounded-full bg-white text-[#ef599a] flex items-center justify-center shrink-0 shadow-md transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5">
            {isLoading ? (
              <Loader2 className="size-4 animate-spin text-[#ef599a]" />
            ) : (
              <ArrowRight className="size-4 stroke-[2.5]" />
            )}
          </span>
        </button>
      </form>

      {/* 5. Switch to Register Link */}
      <div className="text-center pt-2 text-xs text-slate-500 dark:text-slate-400">
        Belum memiliki akun si kecil?{' '}
        <Link
          href="/auth/sign-up"
          className="font-semibold text-[#21b1db] hover:text-[#1da0c7] hover:underline"
        >
          Daftar Sekarang
        </Link>
      </div>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12 text-slate-400 text-xs">
          <Loader2 className="size-5 animate-spin mr-2 text-[#21b1db]" />
          <span>Memuat formulir masuk...</span>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
