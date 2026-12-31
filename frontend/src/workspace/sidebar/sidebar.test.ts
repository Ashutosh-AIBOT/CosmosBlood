import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSidebarWidth,
  EARLIER_DEFAULT_CAP,
  groupThreadsForInbox,
  isStopConfirmValid,
  type ThreadSummary,
} from './sidebarStore.ts';

test('clampSidebarWidth bounds width between 220 and 360px', () => {
  assert.equal(clampSidebarWidth(120), 220);
  assert.equal(clampSidebarWidth(285), 285);
  assert.equal(clampSidebarWidth(900), 360);
  assert.equal(clampSidebarWidth(Number.NaN), 260);
});

test('groupThreadsForInbox groups buckets, skips archived, and caps earlier at 15', () => {
  const rows: ThreadSummary[] = [
    { id: 'n1', title: 'Approve', bucket: 'needs_you', pinned: false, archived: false, revision: 1 },
    { id: 'p1', title: 'Pinned', bucket: 'earlier', pinned: true, archived: false, revision: 1 },
    { id: 'w1', title: 'Working', bucket: 'working', pinned: false, archived: false, revision: 1 },
    { id: 'a1', title: 'Archived', bucket: 'new', pinned: false, archived: true, revision: 1 },
  ];
  for (let i = 0; i < 20; i += 1) {
    rows.push({ id: `e${i}`, title: `Old ${i}`, bucket: 'earlier', pinned: false, archived: false, revision: 1 });
  }
  const capped = groupThreadsForInbox(rows, false);
  assert.equal(capped.needs_you.length, 1);
  assert.equal(capped.pinned.length, 1);
  assert.equal(capped.working.length, 1);
  assert.equal(capped.new.length, 0);
  assert.equal(capped.earlier.length, EARLIER_DEFAULT_CAP);
  assert.equal(capped.hiddenEarlierCount, 5);

  const expanded = groupThreadsForInbox(rows, true);
  assert.equal(expanded.earlier.length, 20);
  assert.equal(expanded.hiddenEarlierCount, 0);
});

test('two-step stop confirmation expires after 4s or when no longer working', () => {
  assert.equal(isStopConfirmValid(1000, 3500, 'working'), true);
  assert.equal(isStopConfirmValid(1000, 5500, 'working'), false);
  assert.equal(isStopConfirmValid(1000, 1500, 'needs_you'), false);
});
