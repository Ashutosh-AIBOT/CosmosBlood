// Pure zero-I/O contract for the L1–L12 Universal Identity Hierarchy.
// Zero imports from legacy repos. Zero secrets, zero brand leaks (cosmos-* only).
export type Level =
  | 'Absolute'
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'L6'
  | 'L7'
  | 'L8'
  | 'L9'
  | 'L10'
  | 'L11'
  | 'L12';

export const LEVEL_RANK: Record<Level, number> = {
  Absolute: 0,
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
  L5: 5,
  L6: 6,
  L7: 7,
  L8: 8,
  L9: 9,
  L10: 10,
  L11: 11,
  L12: 12,
};

export const LEVEL_NAMES: Record<Level, string> = {
  Absolute: 'Absolute',
  L1: 'The Void',
  L2: 'Void Instance',
  L3: 'Galaxy',
  L4: 'Spiral Arm',
  L5: 'Star System',
  L6: 'Planet / Earth',
  L7: 'Place / Observatory',
  L8: 'User (Earthly Identity)',
  L9: 'Company / Workspace',
  L10: 'Profile / Connected Account',
  L11: 'Profile Home Card',
  L12: 'Project Card',
};

export const LEVEL_GROUPS: Record<string, Level[]> = {
  System: ['Absolute'],
  Void: ['L1', 'L2'],
  Cosmos: ['L3', 'L4', 'L5', 'L6', 'L7'],
  Personal: ['L8'],
  Organizations: ['L9'],
  Profiles: ['L10', 'L11'],
  Projects: ['L12'],
};

export interface ScopeTarget {
  level: Level;
  scopeId: string | null;
  entityId: string | null;
  label: string;
  personName?: string;
  creatorUnlocked: boolean;
}

export interface ScopeOption {
  key: string;
  level: Level;
  label: string;
  group: string;
  entityId?: string;
  hasPassword?: boolean;
  visible?: boolean;
}

/** Deterministic key format for scope account identity. */
export function scopeAccountKey(scope: ScopeTarget): string {
  if (scope.level === 'Absolute') return 'absolute';
  if (scope.level === 'L8') return `person:${scope.scopeId ?? 'owner'}`;
  if (scope.entityId) return `scope:${scope.level}:${scope.entityId}`;
  return `scope:${scope.level}`;
}

/** Parse a scope key back into its components. */
export function parseScopeKey(key: string): { level?: Level; entityId?: string } | null {
  if (key === 'absolute') return { level: 'Absolute' };
  if (key.startsWith('person:')) return { level: 'L8', entityId: key.slice(7) };
  if (key.startsWith('scope:')) {
    const rest = key.slice(6);
    const parts = rest.split(':');
    const level = parts[0] as Level;
    if (LEVEL_RANK[level] === undefined) return null;
    const entityId = parts.slice(1).join(':') || undefined;
    return entityId ? { level, entityId } : { level };
  }
  return null;
}

/** Is a target level visible from the current scope? Absolute sees all. */
export function isLevelVisible(scope: ScopeTarget, targetLevel: Level): boolean {
  if (scope.level === 'Absolute') return true;
  return LEVEL_RANK[targetLevel] >= LEVEL_RANK[scope.level];
}

/** Is an entity visible when pinned to a single scopeId? */
export function isEntityVisible(scope: ScopeTarget, level: Level, entityId: string | null): boolean {
  if (scope.scopeId !== null && entityId !== null && scope.scopeId !== entityId) return false;
  return isLevelVisible(scope, level);
}

/** Is creation of targetLevel allowed from current scope? Blocks upward escalation. */
export function isCreationAllowed(scope: ScopeTarget, targetLevel: Level): boolean {
  const targetRank = LEVEL_RANK[targetLevel];
  const scopeRank = LEVEL_RANK[scope.level];
  // Never allow creating higher-ranked (narrower) scopes than current.
  if (targetRank < scopeRank) return false;
  // When pinned to a specific entityId, no sibling creation at same rank.
  if (targetRank === scopeRank && scope.scopeId !== null) return false;
  return true;
}

/** Visibility rule: suppress personal L8 name on Absolute / L1–L7 scopes. */
export function visibleScopeIdentity(scope: ScopeTarget): string {
  const highLevels = new Set(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'Absolute']);
  if (highLevels.has(scope.level)) return scope.label;
  return scope.personName ? `${scope.label} · ${scope.personName}` : scope.label;
}