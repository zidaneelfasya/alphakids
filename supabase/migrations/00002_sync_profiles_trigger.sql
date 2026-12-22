-- ==============================================================================
-- Alpha Kids - 00002 Sync Auth Users to Public Profiles (including email)
-- Idempotent migration: ensures email column, trigger, and backfill exist.
-- ==============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
      split_part(COALESCE(NEW.email, ''), '@', 1),
      'Peserta Alpha Kids'
    ),
    NEW.email,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
      NULLIF(NEW.raw_user_meta_data->>'picture', ''),
      'https://api.dicebear.com/9.x/' ||
        (ARRAY['adventurer','big-smile','bottts','fun-emoji'])[1 + (abs(hashtext(NEW.id::text)) % 4)] ||
        '/svg?seed=' || NEW.id::text || '&backgroundColor=e8f8fa,fef9c3,fdf0f5,ede9fe'
    ),
    'user'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill any auth.users missing from public.profiles
INSERT INTO public.profiles (id, full_name, email, avatar_url, role, created_at, updated_at)
SELECT
  u.id,
  COALESCE(
    NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(u.raw_user_meta_data->>'name'), ''),
    split_part(COALESCE(u.email, ''), '@', 1),
    'Peserta Alpha Kids'
  ),
  u.email,
  COALESCE(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'),
  'user',
  COALESCE(u.created_at, now()),
  now()
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Backfill NULL emails on existing profiles
UPDATE public.profiles p
SET email = u.email, updated_at = now()
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email = '');

-- Backfill NULL or broken legacy DiceBear /moods/ avatar URLs with valid random character avatars
UPDATE public.profiles
SET
  avatar_url = 'https://api.dicebear.com/9.x/' ||
    (ARRAY['adventurer','big-smile','bottts','fun-emoji'])[1 + (abs(hashtext(id::text)) % 4)] ||
    '/svg?seed=' || id::text || '&backgroundColor=e8f8fa,fef9c3,fdf0f5,ede9fe',
  updated_at = now()
WHERE avatar_url IS NULL
   OR avatar_url = ''
   OR avatar_url LIKE '%api.dicebear.com/9.x/moods/%'
   OR avatar_url LIKE '%Simbol Tutor%';
