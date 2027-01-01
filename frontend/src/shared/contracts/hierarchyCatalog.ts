import type { Level } from './accessScope.ts';
import {
  ALL_HIERARCHY_LEVELS,
  CELESTIAL_BODY_SEED,
  GALAXY_SEED,
  PLACE_SEED,
  SPIRAL_ARM_SEED,
  STAR_SYSTEM_SEED,
  VOID_SEED,
} from './hierarchySeeds.ts';

export interface HierarchyChildItem {
  id: string;
  key: string;
  label: string;
  subtitle?: string;
  icon?: string;
  active?: boolean;
  disabled?: boolean;
}

export interface HierarchySection {
  title: string;
  showCount?: boolean;
  emptyText?: string;
  items: HierarchyChildItem[];
}

export interface HierarchyCreateAction {
  id: string;
  label: string;
  placeholder: string;
  targetLevel: Level;
}

export interface LevelDropdownConfig {
  level: Level;
  badge: string;
  icon: string;
  title: string;
  subtitle: string;
  headerKey: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  sections: HierarchySection[];
  createActions: HierarchyCreateAction[];
}

export interface CustomHierarchyEntry {
  id: string;
  parentLevel: Level;
  sectionIndex: number;
  label: string;
  targetLevel: Level;
}

export interface BuildDropdownContext {
  personName?: string;
  activeScopeId?: string | null;
  workspaces?: { id: string; label: string }[];
  companies?: { id: string; label: string }[];
  cards?: { id: string; title: string }[];
  customEntries?: CustomHierarchyEntry[];
}

export const HIERARCHY_STORAGE_KEY = 'cosmos.hierarchy.v1';

export function loadCustomHierarchyEntries(): CustomHierarchyEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(HIERARCHY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CustomHierarchyEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomHierarchyEntries(entries: CustomHierarchyEntry[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(HIERARCHY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export function appendCustomEntry(
  entries: CustomHierarchyEntry[],
  parentLevel: Level,
  sectionIndex: number,
  targetLevel: Level,
  label: string,
): CustomHierarchyEntry[] {
  const trimmed = label.trim();
  if (!trimmed) return entries;
  const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  return [...entries, { id: `${parentLevel}-${slug}-${Date.now()}`, parentLevel, sectionIndex, label: trimmed, targetLevel }];
}

function withCustom(base: HierarchyChildItem[], parentLevel: Level, sectionIndex: number, custom: CustomHierarchyEntry[]): HierarchyChildItem[] {
  const extra = custom
    .filter((e) => e.parentLevel === parentLevel && e.sectionIndex === sectionIndex)
    .map<HierarchyChildItem>((e) => ({
      id: e.id,
      key: e.targetLevel === 'L8' ? `person:${e.id}` : `scope:${e.targetLevel}:${e.id}`,
      label: e.label,
      icon: '●',
    }));
  return [...base, ...extra];
}

export function getLevelDropdownConfig(level: Level, ctx: BuildDropdownContext = {}): LevelDropdownConfig {
  const owner = ctx.personName?.trim() || 'Owner';
  const custom = ctx.customEntries ?? [];
  const workspaces = ctx.workspaces ?? [{ id: 'cosmos-space', label: 'cosmos-space' }];
  const companies = ctx.companies ?? [];
  const cards = ctx.cards ?? [];

  switch (level) {
    case 'Absolute':
      return {
        level, badge: 'ABS', icon: '◐', title: 'Absolute Authority', subtitle: 'All levels & voids', headerKey: 'absolute',
        sections: [{ title: 'Root Scopes', showCount: true, items: [{ id: 'l1-void', key: 'scope:L1', label: 'The Void (L1)', icon: '∅', active: true }, { id: 'l8-owner', key: 'person:owner', label: `${owner} (L8)`, icon: '●' }] }],
        createActions: [],
      };
    case 'L1':
      return {
        level, badge: 'L1', icon: '∅', title: 'The Void Card', subtitle: 'Origin container', headerKey: 'scope:L1',
        sections: [{ title: 'Voids (L2)', items: withCustom(VOID_SEED, 'L1', 0, custom) }],
        createActions: [{ id: 'create-void', label: '+ Create Void', placeholder: 'Void name…', targetLevel: 'L2' }],
      };
    case 'L2':
      return {
        level, badge: 'L2', icon: '◍', title: 'Void 01', subtitle: 'Void Instance', headerKey: 'scope:L2:v1',
        sections: [{ title: 'GALAXIES', showCount: true, items: withCustom(GALAXY_SEED, 'L2', 0, custom) }],
        createActions: [{ id: 'create-galaxy', label: '+ Create Galaxy', placeholder: 'Galaxy name…', targetLevel: 'L3' }],
      };
    case 'L3':
      return {
        level, badge: 'L3', icon: '🌌', title: 'Milky Way', subtitle: 'Galaxy', headerKey: 'scope:L3',
        sections: [{ title: 'SPIRAL ARMS', showCount: true, items: withCustom(SPIRAL_ARM_SEED, 'L3', 0, custom) }],
        createActions: [{ id: 'create-arm', label: '+ Create Spiral Arm', placeholder: 'Spiral arm name…', targetLevel: 'L4' }],
      };
    case 'L4':
      return {
        level, badge: 'L4', icon: '🌀', title: 'Orion Spur (Orion Arm)', subtitle: 'Spiral Arm', headerKey: 'scope:L4',
        sections: [{ title: 'STAR SYSTEMS', showCount: true, items: withCustom(STAR_SYSTEM_SEED, 'L4', 0, custom) }],
        createActions: [{ id: 'create-star', label: '+ Create Star System', placeholder: 'Star system name…', targetLevel: 'L5' }],
      };
    case 'L5':
      return {
        level, badge: 'L5', icon: '★', title: 'Solar System', subtitle: 'Star System', headerKey: 'scope:L5',
        searchable: true, searchPlaceholder: 'Search 10 planets...',
        sections: [{ title: 'CELESTIAL BODIES', showCount: true, items: withCustom(CELESTIAL_BODY_SEED, 'L5', 0, custom) }],
        createActions: [{ id: 'create-body', label: '+ Create L6 Body', placeholder: 'Celestial body name…', targetLevel: 'L6' }],
      };
    case 'L6':
      return {
        level, badge: 'L6', icon: '🌍', title: 'Earth Card', subtitle: 'Celestial Body card', headerKey: 'scope:L6:earth',
        sections: [{ title: 'OBSERVATORY', items: [{ id: 'observatory', key: 'scope:L7:observatory', label: 'Observatory', icon: '⌖', active: true }] }],
        createActions: [],
      };
    case 'L7':
      return {
        level, badge: 'L7', icon: '⌖', title: 'Observatory Places', subtitle: 'Place card', headerKey: 'scope:L7',
        sections: [{ title: 'Places (L7)', items: withCustom(PLACE_SEED, 'L7', 0, custom) }],
        createActions: [{ id: 'create-identity', label: '+ Create Identity', placeholder: 'Identity name…', targetLevel: 'L8' }],
      };
    case 'L8':
      return {
        level, badge: 'L8', icon: '🪐', title: owner, subtitle: 'Identity card', headerKey: 'person:owner',
        sections: [
          { title: 'WORKSPACES', showCount: true, emptyText: 'No workspaces yet.', items: withCustom(workspaces.map((w) => ({ id: w.id, key: `scope:L9:${w.id}`, label: w.label, icon: '▣' })), 'L8', 0, custom) },
          { title: 'COMPANIES', showCount: true, emptyText: 'No companies yet.', items: withCustom(companies.map((c) => ({ id: c.id, key: `scope:L9:${c.id}`, label: c.label, icon: '🏢' })), 'L8', 1, custom) },
        ],
        createActions: [
          { id: 'create-workspace', label: '+ Create Workspace', placeholder: 'Workspace name…', targetLevel: 'L9' },
          { id: 'create-company', label: '+ Create Company', placeholder: 'Company name…', targetLevel: 'L9' },
        ],
      };
    case 'L9':
      return {
        level, badge: 'L9', icon: '▣', title: 'Workspace / Company', subtitle: 'Active workspace', headerKey: 'scope:L9',
        sections: [{ title: 'PROJECT CARDS', showCount: true, emptyText: 'No project cards yet.', items: withCustom(cards.map((c) => ({ id: c.id, key: `scope:L10:${c.id}`, label: c.title, icon: '◫' })), 'L9', 0, custom) }],
        createActions: [{ id: 'create-card', label: '+ Create Project Card', placeholder: 'Project card title…', targetLevel: 'L10' }],
      };
    case 'L10':
      return {
        level, badge: 'L10', icon: '◫', title: 'Project Card', subtitle: 'Scoped project view', headerKey: 'scope:L10',
        sections: [{ title: 'Quick Jump', items: [{ id: 'back-l9', key: 'scope:L9', label: 'Back to Workspace (L9)', icon: '↩' }] }],
        createActions: [],
      };
  }
}

export function filterHierarchySections(sections: HierarchySection[], query: string): HierarchySection[] {
  const q = query.trim().toLowerCase();
  if (!q) return sections;
  return sections.map((sec) => ({
    ...sec,
    items: sec.items.filter((item) => item.label.toLowerCase().includes(q) || (item.subtitle?.toLowerCase().includes(q) ?? false)),
  }));
}

export function resolveLabelForScopeKey(key: string, ctx: BuildDropdownContext = {}): string | null {
  for (const lvl of ALL_HIERARCHY_LEVELS) {
    const cfg = getLevelDropdownConfig(lvl, ctx);
    if (cfg.headerKey === key) return cfg.title;
    for (const sec of cfg.sections) {
      const hit = sec.items.find((it) => it.key === key);
      if (hit) return hit.label;
    }
  }
  return null;
}
