export type SettingsSectionKey =
  | 'profile'
  | 'services'
  | 'ai-accounts'
  | 'browser'
  | 'mcp-servers'
  | 'plugins-skills'
  | 'secrets'
  | 'users-access'
  | 'connected-servers'
  | 'remote-control'
  | 'costs'
  | 'notifications'
  | 'chat'
  | 'voice'
  | 'appearance'
  | 'about'
  | 'system-maintenance';

export type SettingsGroup = 'Account' | 'AI & Tools' | 'Access & Network' | 'Preferences' | 'System';

export interface SettingsSectionMeta {
  id: SettingsSectionKey;
  label: string;
  group: SettingsGroup;
}

export const SETTINGS_NAV_MIN_PX = 180;
export const SETTINGS_NAV_MAX_PX = 360;
export const SETTINGS_NAV_DEFAULT_PX = 224;

export const SETTINGS_CATALOG: readonly SettingsSectionMeta[] = [
  { id: 'profile', label: 'Profile', group: 'Account' },
  { id: 'services', label: 'Services', group: 'Account' },
  { id: 'ai-accounts', label: 'AI accounts', group: 'AI & Tools' },
  { id: 'browser', label: 'Browser', group: 'AI & Tools' },
  { id: 'mcp-servers', label: 'MCP servers', group: 'AI & Tools' },
  { id: 'plugins-skills', label: 'Plugins & skills', group: 'AI & Tools' },
  { id: 'secrets', label: 'Secrets', group: 'Access & Network' },
  { id: 'users-access', label: 'Users & access', group: 'Access & Network' },
  { id: 'connected-servers', label: 'Connected servers', group: 'Access & Network' },
  { id: 'remote-control', label: 'Remote Control', group: 'Access & Network' },
  { id: 'costs', label: 'Costs', group: 'Preferences' },
  { id: 'notifications', label: 'Notifications', group: 'Preferences' },
  { id: 'chat', label: 'Chat', group: 'Preferences' },
  { id: 'voice', label: 'Voice', group: 'Preferences' },
  { id: 'appearance', label: 'Appearance', group: 'Preferences' },
  { id: 'about', label: 'About', group: 'System' },
  { id: 'system-maintenance', label: 'System & Maintenance', group: 'System' },
] as const;

const KNOWN_IDS = new Set<string>(SETTINGS_CATALOG.map((s) => s.id));

export function resolveSettingsSection(raw: string | null | undefined): SettingsSectionKey {
  if (typeof raw === 'string' && KNOWN_IDS.has(raw.trim())) {
    return raw.trim() as SettingsSectionKey;
  }
  return 'profile';
}

export function clampSettingsNavWidth(widthPx: number): number {
  if (!Number.isFinite(widthPx)) return SETTINGS_NAV_DEFAULT_PX;
  return Math.max(SETTINGS_NAV_MIN_PX, Math.min(SETTINGS_NAV_MAX_PX, Math.round(widthPx)));
}

export function filterSettingsSections(query: string): SettingsSectionMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...SETTINGS_CATALOG];
  return SETTINGS_CATALOG.filter(
    (s) => s.label.toLowerCase().includes(q) || s.group.toLowerCase().includes(q) || s.id.includes(q),
  );
}
