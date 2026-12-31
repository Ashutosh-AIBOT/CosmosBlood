import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSplitRatio,
  nextCardMode,
  resolveCardModeVisibility,
  shouldStackSplitVertically,
} from './cardLayoutStore.ts';

test('3-mode card visibility and cycling behave identically without split as a 4th mode', () => {
  assert.deepEqual(resolveCardModeVisibility('normal', true), {
    showPrimary: true,
    showAgent: false,
    showSystem: false,
    stackVertical: false,
  });
  assert.deepEqual(resolveCardModeVisibility('agent', true), {
    showPrimary: true,
    showAgent: true,
    showSystem: false,
    stackVertical: false,
  });
  assert.deepEqual(resolveCardModeVisibility('system', false), {
    showPrimary: false,
    showAgent: false,
    showSystem: true,
    stackVertical: false,
  });
  assert.equal(nextCardMode('normal'), 'agent');
  assert.equal(nextCardMode('agent'), 'system');
  assert.equal(nextCardMode('system'), 'normal');
});

test('split ratio clamps to 20..80 and narrow viewports stack vertically', () => {
  assert.equal(clampSplitRatio(5), 20);
  assert.equal(clampSplitRatio(50), 50);
  assert.equal(clampSplitRatio(95), 80);
  assert.equal(clampSplitRatio(Number.NaN), 50);
  assert.equal(shouldStackSplitVertically(640, true), true);
  assert.equal(shouldStackSplitVertically(1280, true), false);
});
