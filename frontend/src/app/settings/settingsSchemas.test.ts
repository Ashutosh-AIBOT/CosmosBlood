import test from 'node:test';
import assert from 'node:assert/strict';
import { SETTINGS_CATALOG } from '../../modes/settings/settingsCatalog.ts';
import { buildSettingsHeaders } from './settingsApi.ts';
import {
  defaultValuesForSection,
  getSettingsSchema,
  listSettingsSchemas,
  validateCatalogCoverage,
} from './settingsSchemas.ts';

test('settings schemas cover all 17 catalog sections with unique ids and no duplicate fields', () => {
  const schemas = listSettingsSchemas();
  assert.equal(schemas.length, 17);
  assert.equal(SETTINGS_CATALOG.length, 17);

  const ids = schemas.map((s) => s.id);
  assert.equal(new Set(ids).size, 17);

  for (const section of SETTINGS_CATALOG) {
    const schema = getSettingsSchema(section.id);
    assert.equal(schema.id, section.id);
    assert.ok(schema.fields.length > 0);
    const keys = schema.fields.map((f) => f.key);
    assert.equal(new Set(keys).size, keys.length, `duplicate field key in ${section.id}`);
  }

  assert.deepEqual(validateCatalogCoverage(), []);
});

test('every settings schema provides valid defaults for each field', () => {
  for (const schema of listSettingsSchemas()) {
    const defaults = defaultValuesForSection(schema.id);
    for (const field of schema.fields) {
      assert.ok(Object.prototype.hasOwnProperty.call(defaults, field.key), `missing default for ${schema.id}.${field.key}`);
      const value = defaults[field.key];
      if (field.kind === 'toggle') {
        assert.equal(typeof value, 'boolean', `toggle default must be boolean for ${schema.id}.${field.key}`);
      } else {
        assert.equal(typeof value, 'string', `text/select/secret default must be string for ${schema.id}.${field.key}`);
        if (field.kind === 'select') {
          assert.ok((field.options ?? []).includes(value), `select default must be an option for ${schema.id}.${field.key}`);
        }
      }
    }
  }
});

test('buildSettingsHeaders attaches X-Cosmos-CSRF only for mutating save calls', () => {
  const getHeaders = buildSettingsHeaders('GET', 'csrf-token-value');
  assert.equal(getHeaders['X-Cosmos-CSRF'], undefined);
  assert.equal(getHeaders.Accept, 'application/json');

  const putHeaders = buildSettingsHeaders('PUT', 'csrf-token-value');
  assert.equal(putHeaders['X-Cosmos-CSRF'], 'csrf-token-value');
  assert.equal(putHeaders['Content-Type'], 'application/json');

  const missing = buildSettingsHeaders('PUT', null);
  assert.equal(missing['X-Cosmos-CSRF'], undefined);
  assert.equal(missing['Content-Type'], 'application/json');
});
