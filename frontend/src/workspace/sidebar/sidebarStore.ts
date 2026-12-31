export type SidebarMode = 'projects' | 'threads';
export type ThreadBucket = 'needs_you' | 'pinned' | 'new' | 'working' | 'earlier';

export interface ThreadSummary {
  id: string;
  title: string;
  bucket: ThreadBucket;
  pinned: boolean;
  archived: boolean;
  revision: number;
}

export const SIDEBAR_MIN_PX = 220;
export const SIDEBAR_MAX_PX = 360;
export const SIDEBAR_DEFAULT_PX = 260;
export const EARLIER_DEFAULT_CAP = 15;

export function clampSidebarWidth(widthPx: number): number {
  if (!Number.isFinite(widthPx)) return SIDEBAR_DEFAULT_PX;
  return Math.max(SIDEBAR_MIN_PX, Math.min(SIDEBAR_MAX_PX, Math.round(widthPx)));
}

export interface GroupedThreads {
  needs_you: ThreadSummary[];
  pinned: ThreadSummary[];
  new: ThreadSummary[];
  working: ThreadSummary[];
  earlier: ThreadSummary[];
  hiddenEarlierCount: number;
}

export function groupThreadsForInbox(
  rows: ThreadSummary[],
  expandEarlier = false,
): GroupedThreads {
  const out: GroupedThreads = {
    needs_you: [],
    pinned: [],
    new: [],
    working: [],
    earlier: [],
    hiddenEarlierCount: 0,
  };
  for (const row of rows) {
    if (row.archived) continue;
    if (row.bucket === 'needs_you') out.needs_you.push(row);
    else if (row.pinned || row.bucket === 'pinned') out.pinned.push(row);
    else if (row.bucket === 'new') out.new.push(row);
    else if (row.bucket === 'working') out.working.push(row);
    else out.earlier.push(row);
  }
  if (!expandEarlier && out.earlier.length > EARLIER_DEFAULT_CAP) {
    out.hiddenEarlierCount = out.earlier.length - EARLIER_DEFAULT_CAP;
    out.earlier = out.earlier.slice(0, EARLIER_DEFAULT_CAP);
  }
  return out;
}

/** Two-step Stop confirmation guard: expires after 4s or when thread is no longer working. */
export function isStopConfirmValid(
  armedAtMs: number | null,
  nowMs: number,
  currentBucket: ThreadBucket,
  ttlMs = 4000,
): boolean {
  if (armedAtMs === null || currentBucket !== 'working') return false;
  return nowMs - armedAtMs <= ttlMs;
}
