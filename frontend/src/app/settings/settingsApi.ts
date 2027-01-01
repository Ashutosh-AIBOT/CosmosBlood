export interface SettingsSectionPayload {
  section: string;
  values: Record<string, unknown>;
  revision?: number;
  updated_at_ms?: number;
  saved?: boolean;
}

export interface SettingsSaveResult {
  ok: boolean;
  revision?: number;
  error?: string;
  status?: number;
}

export function buildSettingsHeaders(
  method: 'GET' | 'PUT',
  csrfToken: string | null | undefined,
): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method === 'PUT') {
    headers['Content-Type'] = 'application/json';
    const token = typeof csrfToken === 'string' ? csrfToken.trim() : '';
    if (token) {
      headers['X-Cosmos-CSRF'] = token;
    }
  }
  return headers;
}

function parseSectionPayload(data: unknown, section: string): SettingsSectionPayload {
  if (data && typeof data === 'object' && 'values' in data) {
    const record = data as { section?: unknown; values?: unknown; revision?: unknown; updated_at_ms?: unknown; saved?: unknown };
    return {
      section: typeof record.section === 'string' ? record.section : section,
      values:
        record.values && typeof record.values === 'object' && !Array.isArray(record.values)
          ? (record.values as Record<string, unknown>)
          : {},
      revision: typeof record.revision === 'number' ? record.revision : 0,
      updated_at_ms: typeof record.updated_at_ms === 'number' ? record.updated_at_ms : undefined,
      saved: typeof record.saved === 'boolean' ? record.saved : undefined,
    };
  }
  if (data && typeof data === 'object' && 'data' in data) {
    const env = data as { data?: unknown };
    if (env.data && typeof env.data === 'object') {
      return parseSectionPayload(env.data, section);
    }
  }
  if (data && typeof data === 'object' && 'payload' in data) {
    const record = data as { section?: unknown; payload?: unknown; revision?: unknown; saved?: unknown };
    return {
      section: typeof record.section === 'string' ? record.section : section,
      values: record.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
        ? (record.payload as Record<string, unknown>)
        : {},
      revision: typeof record.revision === 'number' ? record.revision : 0,
      updated_at_ms: undefined,
      saved: typeof record.saved === 'boolean' ? record.saved : undefined,
    };
  }
  return { section, values: {}, saved: false };
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as unknown;
    if (data && typeof data === 'object') {
      const record = data as { message?: unknown; error?: unknown };
      if (typeof record.message === 'string' && record.message.trim()) return record.message;
      if (record.error && typeof record.error === 'object') {
        const err = record.error as { message?: unknown };
        if (typeof err.message === 'string' && err.message.trim()) return err.message;
      }
    }
  } catch {
    // fall through
  }
  if (res.status === 401) return 'Authentication required. Please sign in again.';
  if (res.status === 403) return 'You do not have permission to update this section.';
  if (res.status === 409) return 'This section was changed elsewhere. Reload and try again.';
  if (res.status >= 500) return 'Server error while saving settings. Try again.';
  return `Request failed (${res.status}).`;
}

export async function fetchSettingsSection(
  baseUrl: string,
  section: string,
  csrfToken?: string | null,
  signal?: AbortSignal,
): Promise<SettingsSectionPayload | null> {
  try {
    const res = await fetch(`${baseUrl}/api/v1/settings/${encodeURIComponent(section)}`, {
      method: 'GET',
      credentials: 'same-origin',
      headers: buildSettingsHeaders('GET', csrfToken),
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    return parseSectionPayload(data, section);
  } catch {
    return null;
  }
}

export async function saveSettingsSection(
  baseUrl: string,
  section: string,
  values: Record<string, unknown>,
  csrfToken?: string | null,
  expectedRevision = 0,
): Promise<SettingsSaveResult> {
  try {
    const res = await fetch(`${baseUrl}/api/v1/settings/${encodeURIComponent(section)}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: buildSettingsHeaders('PUT', csrfToken),
      body: JSON.stringify({ section, values, expected_revision: expectedRevision }),
    });
    if (res.ok) {
      let revision: number | undefined;
      try {
        const body = (await res.json()) as { revision?: unknown };
        if (typeof body.revision === 'number') revision = body.revision;
      } catch {
        // ignore empty/non-JSON body
      }
      return { ok: true, status: res.status, revision };
    }
    return { ok: false, status: res.status, error: await readErrorMessage(res) };
  } catch {
    return { ok: false, error: 'Backend offline. Changes were not saved.' };
  }
}
