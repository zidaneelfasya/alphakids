/**
 * Validates and sanitizes redirect paths to prevent Open Redirect vulnerabilities.
 * Only permits safe relative paths starting with a single '/'.
 */
export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback: string = '/dashboard'
): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return fallback;
  }

  const trimmed = rawPath.trim();

  // Must start with a single '/' and never '//' or '/\' (protocol-relative / backslash tricks)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  // Reject any control characters or embedded protocol schemes before first query/hash
  const pathPart = trimmed.split(/[?#]/)[0];
  if (/[\r\n\t\\]/.test(trimmed) || pathPart.includes(':')) {
    return fallback;
  }

  return trimmed;
}
