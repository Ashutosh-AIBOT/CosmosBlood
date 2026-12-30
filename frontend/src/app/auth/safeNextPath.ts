/**
 * Sanitizes `?next=` redirect targets to prevent open redirects.
 * Allows only single-leading-slash relative app paths (never `//`, `/\`, or schemes).
 */
export function safeRelativeAppPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return '/';
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return '/';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return '/';
  if (/[\r\n\0]/.test(trimmed)) return '/';
  return trimmed;
}
