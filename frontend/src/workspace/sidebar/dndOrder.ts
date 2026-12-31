export const MIME_COSMOS_PROJECT = 'application/x-cosmos-project';
export const MIME_COSMOS_THREAD = 'application/x-cosmos-thread';
export const SIDEBAR_CLICK_GRACE_MS = 600;

export type DropZone = 'before' | 'after' | 'nest' | 'refuse';

/**
 * Splits a sidebar row vertically into 33% top (`before`), 34% middle (`nest` or `refuse`),
 * and 33% bottom (`after`).
 */
export function resolveRowDropZone(
  rect: { top: number; height: number },
  clientY: number,
  canNest: boolean,
): DropZone {
  if (rect.height <= 0) return 'refuse';
  const ratio = (clientY - rect.top) / rect.height;
  if (ratio < 0.33) return 'before';
  if (ratio > 0.67) return 'after';
  return canNest ? 'nest' : 'refuse';
}

export interface NestableNode {
  id: string;
  parentId: string | null;
}

/** Rejects self-nesting and ancestor -> descendant cycles. */
export function canNestUnderTarget(
  nodes: NestableNode[],
  draggedId: string,
  targetId: string,
): boolean {
  if (draggedId === targetId) return false;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cursor: string | null = targetId;
  const seen = new Set<string>();
  while (cursor !== null) {
    if (cursor === draggedId) return false;
    if (seen.has(cursor)) return false;
    seen.add(cursor);
    cursor = byId.get(cursor)?.parentId ?? null;
  }
  return true;
}

export function isClickGraceActive(lastClickMs: number | null, nowMs: number): boolean {
  if (lastClickMs === null) return false;
  return nowMs - lastClickMs < SIDEBAR_CLICK_GRACE_MS;
}

export function canConfirmProjectDelete(
  expectedTitle: string,
  typedTitle: string,
  hasActiveTurn: boolean,
  blockingWorkflowCount: number,
): boolean {
  if (hasActiveTurn || blockingWorkflowCount > 0) return false;
  return expectedTitle.trim().length > 0 && typedTitle === expectedTitle;
}
