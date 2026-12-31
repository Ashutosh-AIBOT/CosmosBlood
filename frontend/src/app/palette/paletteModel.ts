import { SETTINGS_CATALOG, type SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { rankPaletteEntries, type PaletteEntry } from '../../workspace/palette/paletteRanker.ts';

export type PaletteMode = 'workspace' | 'profile' | 'ai' | 'settings';

export type PaletteAction =
  | { kind: 'mode'; mode: PaletteMode }
  | { kind: 'settings'; section: SettingsSectionKey }
  | { kind: 'theme' };

export interface ActionEntry extends PaletteEntry {
  action: PaletteAction;
}

const MODE_ENTRIES: ActionEntry[] = [
  { id: 'mode-workspace', category: 'projects', title: 'Workspace', subtitle: 'Top-level mode', keywords: ['mode', 'workspace', 'cards'], action: { kind: 'mode', mode: 'workspace' } },
  { id: 'mode-profile', category: 'projects', title: 'Profile', subtitle: 'Top-level mode', keywords: ['mode', 'profile', 'account'], action: { kind: 'mode', mode: 'profile' } },
  { id: 'mode-ai', category: 'projects', title: 'AI', subtitle: 'Top-level mode', keywords: ['mode', 'ai', 'assistant'], action: { kind: 'mode', mode: 'ai' } },
  { id: 'mode-settings', category: 'projects', title: 'Settings', subtitle: 'Top-level mode', keywords: ['mode', 'settings', 'preferences'], action: { kind: 'mode', mode: 'settings' } },
];

function buildEntries(): ActionEntry[] {
  const sectionEntries: ActionEntry[] = SETTINGS_CATALOG.map((s) => ({
    id: `settings-${s.id}`,
    category: 'settings',
    title: s.label,
    subtitle: `Settings · ${s.group}`,
    keywords: ['settings', s.group.toLowerCase(), s.id],
    action: { kind: 'settings', section: s.id },
  }));
  const themeEntry: ActionEntry = {
    id: 'toggle-theme',
    category: 'settings',
    title: 'Toggle theme',
    subtitle: 'Appearance action',
    keywords: ['theme', 'dark', 'light', 'appearance'],
    activityRank: 3,
    action: { kind: 'theme' },
  };
  return [...MODE_ENTRIES, ...sectionEntries, themeEntry];
}

const ALL_ENTRIES = buildEntries();

export function listPaletteEntries(): ActionEntry[] {
  return ALL_ENTRIES.map((e) => ({ ...e, keywords: [...e.keywords] }));
}

export function filterPaletteEntries(query: string): ActionEntry[] {
  const ranked = rankPaletteEntries(ALL_ENTRIES, query, 'all');
  const byId = new Map(ALL_ENTRIES.map((e) => [e.id, e]));
  return ranked.map((e) => byId.get(e.id)).filter((e): e is ActionEntry => Boolean(e));
}
