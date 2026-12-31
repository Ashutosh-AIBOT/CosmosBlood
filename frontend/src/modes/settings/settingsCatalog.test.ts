import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSettingsNavWidth,
  filterSettingsSections,
  resolveSettingsSection,
  SETTINGS_CATALOG,
} from './settingsCatalog.ts';

test('settings catalog contains all 17 canonical sections', () => {
  assert.equal(SETTINGS_CATALOG.length, 17);
  assert.equal(resolveSettingsSection('appearance'), 'appearance');
  assert.equal(resolveSettingsSection('bogus-section'), 'profile');
  assert.equal(resolveSettingsSection(null), 'profile');
});

test('nav width clamps cleanly to 180..360px and filter matches labels/groups', () => {
  assert.equal(clampSettingsNavWidth(100), 180);
  assert.equal(clampSettingsNavWidth(240), 240);
  assert.equal(clampSettingsNavWidth(500), 360);

  const ai = filterSettingsSections('mcp');
  assert.equal(ai.length, 1);
  assert.equal(ai[0].id, 'mcp-servers');
  assert.equal(filterSettingsSections('').length, 17);
});
