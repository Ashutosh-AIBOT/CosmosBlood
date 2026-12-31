export type ResettableCleanup = () => void;

export interface ScopeTarget {
  level: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12' | 'Absolute';
  scopeId: string;
  label: string;
  personName?: string;
}

const HIGH_LEVELS = new Set(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'Absolute']);

/**
 * Privacy rule: suppress personal L8 names when inspecting L1–L7 or Absolute scopes.
 */
export function visibleScopeIdentity(scope: ScopeTarget): string {
  if (HIGH_LEVELS.has(scope.level)) return scope.label;
  return scope.personName ? `${scope.label} · ${scope.personName}` : scope.label;
}

export interface ScopePurgeRegistry {
  registerResettable(fn: ResettableCleanup): () => void;
  registerStreamCloser(fn: ResettableCleanup): () => void;
  getWorldEpoch(): number;
  getSignal(): AbortSignal;
  purgeAndAdvance(nextEpoch: number): { resetCount: number; streamsClosed: number };
}

export function createScopePurgeRegistry(initialEpoch = 0): ScopePurgeRegistry {
  let epoch = initialEpoch;
  let controller = new AbortController();
  const resettables = new Set<ResettableCleanup>();
  const streamClosers = new Set<ResettableCleanup>();

  return {
    registerResettable(fn) {
      resettables.add(fn);
      return () => { resettables.delete(fn); };
    },
    registerStreamCloser(fn) {
      streamClosers.add(fn);
      return () => { streamClosers.delete(fn); };
    },
    getWorldEpoch: () => epoch,
    getSignal: () => controller.signal,
    purgeAndAdvance(nextEpoch) {
      controller.abort('scope_switched');
      controller = new AbortController();
      let streamsClosed = 0;
      for (const close of streamClosers) {
        close();
        streamsClosed += 1;
      }
      let resetCount = 0;
      for (const reset of resettables) {
        reset();
        resetCount += 1;
      }
      epoch = nextEpoch;
      return { resetCount, streamsClosed };
    },
  };
}
