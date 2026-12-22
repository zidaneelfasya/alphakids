/**
 * Kid-friendly Random Character Avatar Helper for Alpha Kids
 * Uses verified DiceBear v9.x character styles (adventurer, big-smile, bottts, fun-emoji)
 * with Alpha Kids pastel background palette.
 */
const CHARACTER_STYLES = ['adventurer', 'big-smile', 'bottts', 'fun-emoji'] as const;
const PASTEL_BACKGROUNDS = 'e8f8fa,fef9c3,fdf0f5,ede9fe';

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Generates a valid DiceBear v9.x character avatar URL.
 * Deterministically picks a playful character style from the seed, or randomizes if no seed is given.
 */
export function getRandomCharacterAvatar(seed?: string | null): string {
  const safeSeed =
    (seed && seed.trim()) ||
    `AlphaKids-${Math.random().toString(36).slice(2, 10)}`;
  const style = CHARACTER_STYLES[hashSeed(safeSeed) % CHARACTER_STYLES.length];
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(safeSeed)}&backgroundColor=${PASTEL_BACKGROUNDS}`;
}

/**
 * Backward-compatible alias used across auth, dashboard, and admin components.
 */
export function getDicebearMoodsAvatar(seed?: string | null): string {
  return getRandomCharacterAvatar(seed);
}

/**
 * Resolves a valid user avatar URL, automatically replacing broken legacy URLs
 * (such as deprecated DiceBear /9.x/moods/ 404 URLs or placeholder icons).
 */
export function resolveUserAvatar(
  avatarUrl?: string | null,
  fallbackSeed?: string | null
): string {
  const trimmed = avatarUrl?.trim();
  const isBrokenLegacy =
    !trimmed ||
    trimmed.includes('Simbol Tutor') ||
    trimmed.includes('api.dicebear.com/9.x/moods/');

  if (isBrokenLegacy) {
    return getRandomCharacterAvatar(fallbackSeed);
  }

  return trimmed;
}
