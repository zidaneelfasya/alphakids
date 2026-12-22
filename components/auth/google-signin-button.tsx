'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            nonce?: string;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  mode: 'login' | 'signup';
  nextUrl: string;
  disabled?: boolean;
}

async function generateNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  const rawNonce = btoa(String.fromCharCode(...randomBytes));

  const encoder = new TextEncoder();
  const encoded = encoder.encode(rawNonce);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  return { rawNonce, hashedNonce };
}

export function GoogleSignInButton({
  mode,
  nextUrl,
  disabled = false,
}: GoogleSignInButtonProps) {
  const router = useRouter();
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const rawNonceRef = useRef<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGisReady, setIsGisReady] = useState(false);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

  const safeNext =
    nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : '/dashboard';

  // Fallback OAuth redirect handler (used only when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured)
  const handleFallbackOAuth = async () => {
    const supabase = createClient();
    setIsLoading(true);

    try {
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (error) {
        toast.error(
          error.message ||
            (mode === 'login' ? 'Gagal masuk dengan Google.' : 'Gagal mendaftar dengan Google.')
        );
        setIsLoading(false);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan Google OAuth.');
      setIsLoading(false);
    }
  };

  const handleCredentialResponse = useCallback(
    async (response: { credential?: string }) => {
      if (!response.credential) {
        toast.error('Kredensial Google tidak diterima. Silakan coba lagi.');
        return;
      }

      setIsLoading(true);
      const supabase = createClient();

      try {
        const { error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: response.credential,
          nonce: rawNonceRef.current || undefined,
        });

        if (error) {
          toast.error(error.message || 'Gagal memverifikasi akun Google.');
          setIsLoading(false);
          return;
        }

        toast.success(
          mode === 'login'
            ? 'Berhasil masuk dengan Google! Mengalihkan...'
            : 'Pendaftaran dengan Google berhasil! Mengalihkan...'
        );
        router.push(safeNext);
        router.refresh();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : 'Terjadi kendala saat login Google.');
        setIsLoading(false);
      }
    },
    [mode, router, safeNext]
  );

  useEffect(() => {
    if (!googleClientId) return;

    let cancelled = false;

    const initGis = async () => {
      if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) return;

      const { rawNonce, hashedNonce } = await generateNoncePair();
      if (cancelled) return;
      rawNonceRef.current = rawNonce;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleCredentialResponse,
        nonce: hashedNonce,
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true,
      });

      const containerWidth = Math.min(
        400,
        Math.max(240, Math.floor(buttonContainerRef.current.offsetWidth || 340))
      );

      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: mode === 'login' ? 'continue_with' : 'signup_with',
        shape: 'pill',
        logo_alignment: 'center',
        width: containerWidth,
        locale: 'id',
      });

      setIsGisReady(true);
    };

    if (window.google?.accounts?.id) {
      initGis();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener('load', initGis);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initGis);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGis;
    script.onerror = () => {
      if (!cancelled) {
        console.warn('[GoogleSignInButton] Failed to load Google Identity Services script.');
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [googleClientId, handleCredentialResponse, mode]);

  // If NEXT_PUBLIC_GOOGLE_CLIENT_ID is configured, render Google Identity Services (direct domain branding)
  if (googleClientId) {
    return (
      <div className="relative w-full">
        <div
          ref={buttonContainerRef}
          className={`w-full min-h-[44px] flex items-center justify-center transition-opacity ${
            disabled || isLoading ? 'opacity-50 pointer-events-none' : ''
          }`}
        />

        {(!isGisReady || isLoading) && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 text-xs font-semibold">
            <Loader2 className="size-4 animate-spin text-[#21b1db]" />
            <span>
              {isLoading ? 'Memverifikasi akun Google...' : 'Memuat tombol Google...'}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Fallback button (Supabase OAuth redirect flow) when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set
  return (
    <button
      type="button"
      onClick={handleFallbackOAuth}
      disabled={isLoading || disabled}
      className="w-full flex items-center justify-center gap-3 h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-slate-300 dark:hover:border-slate-600 transition-all shadow-xs active:scale-[0.99] disabled:opacity-60 cursor-pointer"
    >
      {isLoading ? (
        <Loader2 className="size-4 animate-spin text-[#21b1db]" />
      ) : (
        <svg className="size-4 shrink-0" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            fill="#EA4335"
          />
        </svg>
      )}
      <span>
        {isLoading
          ? 'Menghubungkan...'
          : mode === 'login'
          ? 'Lanjutkan dengan Google'
          : 'Daftar Cepat dengan Google'}
      </span>
    </button>
  );
}
