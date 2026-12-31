/* Single /api/v1/* path normalizer preventing proxy double-prefixing. */

const API_V1_PREFIX = '/api/v1';

export function resolveApiBaseUrl(hostKind: 'desktop' | 'web', desktopSidecarUrl?: string): string {
  if (hostKind === 'desktop' && desktopSidecarUrl) {
    return desktopSidecarUrl.replace(/\/+$/, '');
  }
  return API_V1_PREFIX;
}

export function normalizeApiV1Path(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  const trimmedPath = path.trim();
  if (!trimmedPath) {
    throw new Error('API path must be non-empty');
  }

  const withSlash = trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
  if (/^\/api\/v1\/api\/v1(?:\/|$)/i.test(withSlash)) {
    throw new Error(`Double /api/v1 prefix detected in path: ${withSlash}`);
  }
  if (/\/api\/v1\/api\/v1(?:\/|$)/i.test(cleanBase)) {
    throw new Error(`Double /api/v1 prefix detected in baseUrl: ${cleanBase}`);
  }

  const baseHasV1 = /\/api\/v1$/i.test(cleanBase);
  const pathHasV1 = /^\/api\/v1(?:\/|$|\?)/i.test(withSlash);

  if (baseHasV1 && pathHasV1) {
    const suffix = withSlash.slice(API_V1_PREFIX.length);
    return `${cleanBase}${suffix.startsWith('/') || suffix.startsWith('?') || suffix === '' ? suffix : `/${suffix}`}`;
  }
  if (!baseHasV1 && pathHasV1) {
    return cleanBase ? `${cleanBase}${withSlash}` : withSlash;
  }
  if (baseHasV1 && !pathHasV1) {
    return `${cleanBase}${withSlash}`;
  }
  return cleanBase ? `${cleanBase}${API_V1_PREFIX}${withSlash}` : `${API_V1_PREFIX}${withSlash}`;
}

export function isTerminalPollStatus(status: number): boolean {
  return status === 401 || status === 403 || status === 404;
}
