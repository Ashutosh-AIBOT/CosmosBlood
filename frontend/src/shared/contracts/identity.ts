// Zero-dep TypeScript mirror of packages/identity (cosmos.identity).

export const LAYER_IDS = [
  'L1', 'L2', 'L3', 'L4', 'L5', 'L6',
  'L7', 'L8', 'L9', 'L10', 'L11', 'L12',
] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const WORLD_KINDS = ['Earth', 'VoidPlans', 'System'] as const;
export type WorldKind = (typeof WORLD_KINDS)[number];

export const WORK_DOMAINS = [
  'President', 'Pm', 'Dm', 'Research', 'Trading',
  'Jobs', 'Security', 'Content', 'General',
] as const;
export type WorkDomain = (typeof WORK_DOMAINS)[number];

export type AccessScope =
  | { kind: 'Absolute' }
  | {
      kind: 'Level';
      level: LayerId;
      scope_id: string | null;
      person_id: string | null;
      world: WorldKind | null;
      label: string | null;
    };

export interface ScopeEntity {
  id: string;
  tenant_id: string;
  owner_user_id: string;
  level: LayerId;
  parent_id: string | null;
  path_prefix: string;
  kind: string | null;
  title: string;
  card_type: string | null;
  work_domain: WorkDomain | null;
  created_at_ms: number;
}

export interface ScopeRolePolicy {
  can_use_browser: boolean;
  can_use_computer_use: boolean;
  can_use_freelancer: boolean;
  can_read_sibling_cards: boolean;
  denied_tools: string[];
}

export interface LayerMeta {
  level: LayerId;
  rank: number;
  name: string;
  code: LayerId;
}

export const BASE_LEVELS: readonly LayerMeta[] = [
  { level: 'L1', rank: 1, name: 'The Void', code: 'L1' },
  { level: 'L2', rank: 2, name: 'Void Instance', code: 'L2' },
  { level: 'L3', rank: 3, name: 'Galaxy', code: 'L3' },
  { level: 'L4', rank: 4, name: 'Spiral Arm', code: 'L4' },
  { level: 'L5', rank: 5, name: 'Star System', code: 'L5' },
  { level: 'L6', rank: 6, name: 'Celestial Body', code: 'L6' },
  { level: 'L7', rank: 7, name: 'Observatory Place', code: 'L7' },
  { level: 'L8', rank: 8, name: 'Identity', code: 'L8' },
  { level: 'L9', rank: 9, name: 'Workspace/Company', code: 'L9' },
  { level: 'L10', rank: 10, name: 'Profile/Account', code: 'L10' },
  { level: 'L11', rank: 11, name: 'Profile Home', code: 'L11' },
  { level: 'L12', rank: 12, name: 'Project Card', code: 'L12' },
] as const;

export function levelRank(level: LayerId): number {
  return Number(level.slice(1));
}

export function defaultAccessScope(personId: string | null = null): AccessScope {
  return {
    kind: 'Level',
    level: 'L8',
    scope_id: null,
    person_id: personId,
    world: null,
    label: null,
  };
}

export function isSegmentPrefix(viewerPrefix: string, targetPrefix: string): boolean {
  const v = viewerPrefix.trim();
  const t = targetPrefix.trim();
  if (!v || !t || !v.startsWith('/') || !t.startsWith('/')) return false;
  if (v === t) return true;
  const prefix = v.endsWith('/') ? v : `${v}/`;
  return t.startsWith(prefix);
}

export function isInScope(viewer: ScopeEntity, target: ScopeEntity): boolean {
  if (!viewer.tenant_id || viewer.tenant_id !== target.tenant_id) return false;
  if (viewer.level === 'L12') {
    return viewer.id === target.id && viewer.path_prefix === target.path_prefix;
  }
  return isSegmentPrefix(viewer.path_prefix, target.path_prefix);
}

export function resolveScopeIdentity(
  scope: AccessScope,
  targetLevel: LayerId,
): string | null {
  if (levelRank(targetLevel) < 8) return null;
  if (scope.kind === 'Absolute') return null;
  return scope.person_id;
}

const BROWSER_LEVELS = new Set<LayerId>(['L1', 'L7', 'L8', 'L10', 'L11']);
const CODING_TYPES = new Set(['freelance', 'freelancer', 'coding_project']);

export function resolveRolePolicy(entity: ScopeEntity): ScopeRolePolicy {
  const codingCard =
    entity.card_type !== null && CODING_TYPES.has(entity.card_type.trim().toLowerCase());
  const can_use_browser = BROWSER_LEVELS.has(entity.level);
  const can_use_computer_use = entity.level === 'L12' ? codingCard : true;
  const can_use_freelancer = codingCard || levelRank(entity.level) <= 10;
  const can_read_sibling_cards = entity.level !== 'L12';
  const denied_tools: string[] = [];
  if (!can_use_browser) denied_tools.push('browser');
  if (!can_use_computer_use) denied_tools.push('computer_use');
  return {
    can_use_browser,
    can_use_computer_use,
    can_use_freelancer,
    can_read_sibling_cards,
    denied_tools,
  };
}
