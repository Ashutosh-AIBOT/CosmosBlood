export interface SettingsSectionPayload {
  section: string;
  values: Record<string, unknown>;
  updated_at_ms?: number;
}

export async function fetchSettingsSection(
  baseUrl: string,
  section: string,
  signal?: AbortSignal,
): Promise<SettingsSectionPayload | null> {
  try {
    const res = await fetch(`${baseUrl}/api/v1/settings/${encodeURIComponent(section)}`, {
      method: 'GET',
      credentials: 'same-origin',
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (data && typeof data === 'object' && 'values' in data) {
      return data as SettingsSectionPayload;
    }
    if (data && typeof data === 'object' && 'data' in data) {
      const env = data as { data?: unknown };
      if (env.data && typeof env.data === 'object') return env.data as SettingsSectionPayload;
    }
    return { section, values: {} };
  } catch {
    return null;
  }
}

export async function saveSettingsSection(
  baseUrl: string,
  section: string,
  values: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/api/v1/settings/${encodeURIComponent(section)}`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, values }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
