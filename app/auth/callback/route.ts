import { createClient } from '@/lib/supabase/server';
import { ensureProfileForAuthUser } from '@/lib/auth/guards';
import { sanitizeRedirectPath } from '@/lib/auth/redirect';
import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = sanitizeRedirectPath(
    searchParams.get('next') || searchParams.get('redirect'),
    '/dashboard'
  );
  const oauthError = searchParams.get('error_description') || searchParams.get('error');

  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/auth/error?error=${encodeURIComponent(oauthError)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/auth/error?error=${encodeURIComponent('Kode autentikasi tidak ditemukan atau tautan sudah tidak berlaku.')}`
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    const message = error?.message || 'Gagal menukar kode autentikasi menjadi sesi aktif.';
    return NextResponse.redirect(
      `${origin}/auth/error?error=${encodeURIComponent(message)}`
    );
  }

  // Ensure the authenticated user is synced into public.profiles immediately (with email)
  try {
    await ensureProfileForAuthUser(data.user);
  } catch (syncError) {
    console.error('[Auth Callback] Failed to sync user profile:', syncError);
  }

  const forwardedHost = request.headers.get('x-forwarded-host');
  const isLocalEnv = process.env.NODE_ENV === 'development';

  if (isLocalEnv) {
    return NextResponse.redirect(`${origin}${next}`);
  } else if (forwardedHost) {
    return NextResponse.redirect(`https://${forwardedHost}${next}`);
  } else {
    return NextResponse.redirect(`${origin}${next}`);
  }
}
