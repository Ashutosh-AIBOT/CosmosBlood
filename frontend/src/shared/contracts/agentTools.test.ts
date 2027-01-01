import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_TOOLS,
  getAgentToolDescriptor,
  matchAgentToolShortcut,
} from './agentTools.ts';

test('AGENT_TOOLS defines all 7 tools in canonical launcher order', () => {
  assert.deepEqual(
    AGENT_TOOLS.map((t) => t.id),
    ['browser', 'files', 'review', 'followups', 'terminal', 'context', 'sidechat'],
  );
});

test('AGENT_TOOLS carries exact shortcut labels', () => {
  const byId = Object.fromEntries(AGENT_TOOLS.map((t) => [t.id, t.shortcut]));
  assert.deepEqual(byId, {
    browser: 'Ctrl+Shift+B',
    files: 'Ctrl+Shift+E',
    review: 'Ctrl+Shift+D',
    followups: null,
    terminal: 'Ctrl+J',
    context: null,
    sidechat: 'Ctrl+Shift+J',
  });
});

test('AGENT_TOOLS marks review and context as live', () => {
  assert.equal(getAgentToolDescriptor('review').phase, 'live');
  assert.equal(getAgentToolDescriptor('context').phase, 'live');
  assert.equal(getAgentToolDescriptor('browser').phase, 'phase-6');
  assert.equal(getAgentToolDescriptor('files').phase, 'phase-2');
  assert.equal(getAgentToolDescriptor('followups').phase, 'phase-3');
  assert.equal(getAgentToolDescriptor('terminal').phase, 'phase-5');
  assert.equal(getAgentToolDescriptor('sidechat').phase, 'phase-4');
});

test('matchAgentToolShortcut resolves Ctrl+Shift and Ctrl+J accurately', () => {
  assert.equal(matchAgentToolShortcut({ key: 'B', ctrlKey: true, metaKey: false, shiftKey: true }), 'browser');
  assert.equal(matchAgentToolShortcut({ key: 'e', ctrlKey: true, metaKey: false, shiftKey: true }), 'files');
  assert.equal(matchAgentToolShortcut({ key: 'D', ctrlKey: false, metaKey: true, shiftKey: true }), 'review');
  assert.equal(matchAgentToolShortcut({ key: 'j', ctrlKey: true, metaKey: false, shiftKey: false }), 'terminal');
  assert.equal(matchAgentToolShortcut({ key: 'J', ctrlKey: true, metaKey: false, shiftKey: true }), 'sidechat');
});

test('matchAgentToolShortcut ignores plain keys, Alt combos, and unbound chords', () => {
  assert.equal(matchAgentToolShortcut({ key: 'b', ctrlKey: false, metaKey: false, shiftKey: true }), null);
  assert.equal(matchAgentToolShortcut({ key: 'j', ctrlKey: true, metaKey: false, shiftKey: false, altKey: true }), null);
  assert.equal(matchAgentToolShortcut({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false }), null);
  assert.equal(matchAgentToolShortcut({ key: 'b', ctrlKey: true, metaKey: false, shiftKey: false }), null);
});
