import test from 'node:test';
import assert from 'node:assert/strict';
import { SETTINGS_CATALOG } from '../../modes/settings/settingsCatalog.ts';
import { filterPaletteEntries, listPaletteEntries } from './paletteModel.ts';

test('palette entries include 4 modes, 17 settings sections, and theme toggle', () => {
  const entries = listPaletteEntries();
  const modeEntries = entries.filter((e) => e.action.kind === 'mode');
  const settingsEntries = entries.filter((e) => e.action.kind === 'settings');
  const themeEntries = entries.filter((e) => e.action.kind === 'theme');

  assert.equal(modeEntries.length, 4);
  assert.deepEqual(modeEntries.map((e) => e.action.kind === 'mode' && e.action.mode).sort(), ['ai', 'profile', 'settings', 'workspace']);
  assert.equal(settingsEntries.length, SETTINGS_CATALOG.length);
  assert.equal(settingsEntries.length, 17);
  assert.equal(themeEntries.length, 1);

  const ids = entries.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('palette ranker filters modes and settings sections by query', () => {
  const mcp = filterPaletteEntries('mcp');
  assert.ok(mcp.some((e) => e.id === 'settings-mcp-servers'));

  const workspace = filterPaletteEntries('workspace');
  assert.equal(workspace[0]?.id, 'mode-workspace');

  const appearance = filterPaletteEntries('appearance');
  assert.ok(appearance.some((e) => e.id === 'settings-appearance'));

  const theme = filterPaletteEntries('theme');
  assert.ok(theme.some((e) => e.id === 'toggle-theme'));
});
