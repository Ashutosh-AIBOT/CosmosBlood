import test from 'node:test';
import assert from 'node:assert/strict';
import { createScopePurgeRegistry, visibleScopeIdentity } from './scopePurge.ts';

test('purgeAndAdvance aborts in-flight requests, closes streams, and resets stores', () => {
  const reg = createScopePurgeRegistry(1);
  const oldSignal = reg.getSignal();
  let resetCalls = 0;
  let streamCloses = 0;

  reg.registerResettable(() => { resetCalls += 1; });
  reg.registerStreamCloser(() => { streamCloses += 1; });

  const report = reg.purgeAndAdvance(2);
  assert.equal(oldSignal.aborted, true);
  assert.equal(reg.getSignal().aborted, false);
  assert.equal(reg.getWorldEpoch(), 2);
  assert.equal(resetCalls, 1);
  assert.equal(streamCloses, 1);
  assert.deepEqual(report, { resetCount: 1, streamsClosed: 1 });
});

test('visibleScopeIdentity suppresses L8 personal names in L1-L7 and Absolute views', () => {
  assert.equal(
    visibleScopeIdentity({ level: 'L1', scopeId: '/L1', label: 'The Void', personName: 'Ashutosh' }),
    'The Void',
  );
  assert.equal(
    visibleScopeIdentity({ level: 'L7', scopeId: '/L7', label: 'Observatory', personName: 'Ashutosh' }),
    'Observatory',
  );
  assert.equal(
    visibleScopeIdentity({ level: 'L8', scopeId: '/L8/u1', label: 'Identity', personName: 'Ashutosh' }),
    'Identity · Ashutosh',
  );
});
