export const SANDBOX_MAX_ITEMS = 100;
export const SANDBOX_MAX_BODY_BYTES = 200_000;
export const FRAME_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:;";
export const SANDBOX_ATTR = 'allow-scripts';

export const SANDBOX_ALLOWED_KEYS = [
  'cardId',
  'cardTitle',
  'level',
  'cardType',
  'scopeLabel',
  'theme',
  'palette',
  'accentColor',
  'projectStatus',
  'threadCount',
  'activeModel',
  'todayIso',
  'costTodayUsd',
  'pendingApprovals',
  'mcpConnected',
  'viewMode',
] as const;

const ALLOWED_SET = new Set<string>(SANDBOX_ALLOWED_KEYS);

export function isSandboxKeyAllowed(key: string): boolean {
  return ALLOWED_SET.has(key);
}

export function validateArtifactPayload(itemCount: number, body: string): { ok: true } | { ok: false; status: 400 | 413; error: string } {
  if (itemCount >= SANDBOX_MAX_ITEMS) {
    return { ok: false, status: 400, error: 'workspace_item_limit_exceeded' };
  }
  const bytes = new TextEncoder().encode(body).byteLength;
  if (bytes > SANDBOX_MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'payload_too_large' };
  }
  return { ok: true };
}

export function handleBridgeKeyRequest(
  key: string,
  values: Record<string, unknown>,
  trustedSource: boolean,
): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!trustedSource) return { ok: false, error: 'untrusted_source' };
  if (!isSandboxKeyAllowed(key)) return { ok: false, error: 'key_not_allowed' };
  return { ok: true, value: values[key] ?? null };
}

export function isPowerAllowedForLevel(level: string, power: string): boolean {
  if (level === 'L12' && power === 'browser') return false;
  return true;
}
