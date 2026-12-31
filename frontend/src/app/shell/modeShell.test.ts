import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAppModeStore,
  isBaseAppMode,
  resolveShortcutAction,
} from './useAppModeStore.ts';

test('mode switching tracks visited modes and never persists settings as previousMode', () => {
  const store = createAppModeStore(0);
  store.setMode('ai');
  assert.equal(store.getState().mode, 'ai');
  assert.equal(store.getState().previousMode, 'ai');

  store.openSettings('Appearance');
  assert.equal(store.getState().mode, 'settings');
  assert.equal(store.getState().settingsSection, 'Appearance');
  assert.equal(store.getState().previousMode, 'ai');
  assert.deepEqual(store.getState().visitedModes, ['advanced', 'ai', 'settings']);

  store.exitSettings();
  assert.equal(store.getState().mode, 'ai');
  assert.equal(isBaseAppMode('settings'), false);
  assert.equal(isBaseAppMode('profile'), true);
});

test('resetForEpoch clears all visited modes and resets to default base mode', () => {
  const store = createAppModeStore(1);
  store.setMode('profile');
  store.openSettings('Costs');
  store.toggleSidebar();
  store.resetForEpoch(2);

  assert.equal(store.getState().worldEpoch, 2);
  assert.equal(store.getState().mode, 'advanced');
  assert.equal(store.getState().sidebarCollapsed, false);
  assert.deepEqual(store.getState().visitedModes, ['advanced']);
});

test('global shortcuts route Cmd/Ctrl+, to canonical settings and Escape back', () => {
  assert.deepEqual(resolveShortcutAction({ key: ',', ctrlKey: true }, 'ai'), { type: 'settings' });
  assert.deepEqual(resolveShortcutAction({ key: 'k', metaKey: true }, 'advanced'), { type: 'quick-switcher' });
  assert.deepEqual(resolveShortcutAction({ key: 'b', ctrlKey: true }, 'profile'), { type: 'toggle-sidebar' });
  assert.deepEqual(resolveShortcutAction({ key: '3', ctrlKey: true }, 'advanced'), { type: 'slot', index: 2 });
  assert.equal(resolveShortcutAction({ key: '3', ctrlKey: true }, 'ai'), null);
  assert.deepEqual(resolveShortcutAction({ key: 'Escape' }, 'settings'), { type: 'escape' });
});
