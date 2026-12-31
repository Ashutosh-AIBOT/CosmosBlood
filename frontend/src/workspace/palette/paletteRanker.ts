export type PaletteCategory =
  | 'quick'
  | 'all'
  | 'chats'
  | 'projects'
  | 'files'
  | 'artifacts'
  | 'schedules'
  | 'settings';

export interface PaletteEntry {
  id: string;
  category: Exclude<PaletteCategory, 'quick' | 'all'>;
  title: string;
  subtitle?: string;
  depth?: number;
  activityRank?: number;
  keywords: string[];
}

export interface ParsedPaletteQuery {
  scope: 'all' | 'active' | 'commands' | 'projects';
  term: string;
}

export function parsePaletteQuery(raw: string): ParsedPaletteQuery {
  const trimmed = raw.trim();
  if (trimmed.startsWith('@active')) {
    return { scope: 'active', term: trimmed.slice(7).trim().toLowerCase() };
  }
  if (trimmed.startsWith('>')) {
    return { scope: 'commands', term: trimmed.slice(1).trim().toLowerCase() };
  }
  if (trimmed.startsWith('#')) {
    return { scope: 'projects', term: trimmed.slice(1).trim().toLowerCase() };
  }
  return { scope: 'all', term: trimmed.toLowerCase() };
}

function matchScore(entry: PaletteEntry, term: string): number {
  if (!term) return 1;
  const title = entry.title.toLowerCase();
  if (title === term) return 100;
  if (title.startsWith(term)) return 60;
  if (title.includes(term)) return 35;
  if (entry.keywords.some((k) => k.toLowerCase().includes(term))) return 20;
  return 0;
}

export function rankPaletteEntries(
  entries: PaletteEntry[],
  rawQuery: string,
  category: PaletteCategory = 'all',
): PaletteEntry[] {
  const parsed = parsePaletteQuery(rawQuery);
  const scored: Array<{ entry: PaletteEntry; score: number }> = [];

  for (const entry of entries) {
    if (category !== 'all' && category !== 'quick' && entry.category !== category) continue;
    if (parsed.scope === 'active' && (entry.activityRank ?? 0) < 2) continue;
    if (parsed.scope === 'commands' && entry.category !== 'settings') continue;
    if (parsed.scope === 'projects' && entry.category !== 'projects') continue;

    const score = matchScore(entry, parsed.term);
    if (score === 0) continue;
    scored.push({ entry, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.entry.activityRank ?? 0) - (a.entry.activityRank ?? 0);
  });
  return scored.map((s) => s.entry);
}
