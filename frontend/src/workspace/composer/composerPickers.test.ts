import test from 'node:test';
import assert from 'node:assert/strict';
import {
  armStopToSendGuard,
  canSkipSingleLineResize,
  isSubmitGuarded,
  planModelSwitch,
  shouldIgnoreDoubleToggle,
  togglePlanMode,
  type ComposerPickerSelection,
} from './composerState.ts';

test('canSkipSingleLineResize prevents layout thrash on single-line typing', () => {
  assert.equal(canSkipSingleLineResize('hello world', 36, 44), true);
  assert.equal(canSkipSingleLineResize('line1\nline2', 36, 44), false);
  assert.equal(canSkipSingleLineResize('long wrapped line', 62, 44), false);
});

test('Stop -> Send guard blocks accidental submit within 180ms window', () => {
  const until = armStopToSendGuard(1000, 180);
  assert.equal(isSubmitGuarded(1050, until), true);
  assert.equal(isSubmitGuarded(1179, until), true);
  assert.equal(isSubmitGuarded(1180, until), false);
});

test('double-toggle guard ignores follow-up click inside interaction window', () => {
  assert.equal(shouldIgnoreDoubleToggle(null, 500), false);
  assert.equal(shouldIgnoreDoubleToggle(500, 560), true);
  assert.equal(shouldIgnoreDoubleToggle(500, 700), false);
});

test('planModelSwitch defers during streaming and toggles plan mode cleanly', () => {
  const sel: ComposerPickerSelection = {
    providerId: 'kilo',
    modelId: 'glyph-cluster',
    reasoningEffort: 'high',
    connectionId: 'default',
    mode: 'auto',
    limits: { maxSteps: 50, maxSpendUsd: 5 },
  };
  const mid = planModelSwitch(sel, 'deepseek-v4.1-flash-free', true, true);
  assert.equal(mid.selection.modelId, 'glyph-cluster');
  assert.deepEqual(mid.deferred, {
    pending: true,
    targetModelId: 'deepseek-v4.1-flash-free',
    compactFirst: true,
  });

  const idle = planModelSwitch(sel, 'deepseek-v4.1-flash-free', false);
  assert.equal(idle.selection.modelId, 'deepseek-v4.1-flash-free');
  assert.equal(idle.deferred, null);

  assert.equal(togglePlanMode('auto'), 'plan');
  assert.equal(togglePlanMode('plan', 'auto_review'), 'auto_review');
});
