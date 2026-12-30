import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ERROR_CODES,
  USER_ROLES,
  APP_MODES,
  CARD_MODES,
  SETTINGS_SECTION_IDS,
  CLI_PROVIDER_IDS,
  ErrorCodeSchema,
  UserRoleSchema,
  AppModeSchema,
  CardModeSchema,
  SettingsSectionIdSchema,
  CliProviderIdSchema,
  AppErrorSchema,
  createApiEnvelopeSchema,
  createPaginatedResultSchema,
} from './api.ts';

const SCHEMA_DIR = join(process.cwd(), 'schemas', 'api-v1');

function readJson(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(SCHEMA_DIR, name), 'utf8')) as Record<
    string,
    unknown
  >;
}

test('exact Blood JSON wire fixtures parse cleanly', () => {
  const okFixture =
    '{"ok":true,"data":"Agent","error":null,"request_id":"req-001"}';
  const errFixture =
    '{"ok":false,"data":null,"error":{"code":"NotFound","message":"card missing","remediation_action":"check_card_id","retryable":false,"http_status":404,"retry_after_ms":null},"request_id":"req-002"}';
  const pageFixture =
    '{"items":["Claude","Codex"],"next_cursor":"cur-2","total_hint":8}';

  const cardEnvelope = createApiEnvelopeSchema(CardModeSchema);
  assert.deepEqual(cardEnvelope.parse(JSON.parse(okFixture)), {
    ok: true,
    data: 'Agent',
    error: null,
    request_id: 'req-001',
  });
  assert.deepEqual(cardEnvelope.parse(JSON.parse(errFixture)), {
    ok: false,
    data: null,
    error: {
      code: 'NotFound',
      message: 'card missing',
      remediation_action: 'check_card_id',
      retryable: false,
      http_status: 404,
      retry_after_ms: null,
    },
    request_id: 'req-002',
  });

  const cliPage = createPaginatedResultSchema(CliProviderIdSchema);
  assert.deepEqual(cliPage.parse(JSON.parse(pageFixture)), {
    items: ['Claude', 'Codex'],
    next_cursor: 'cur-2',
    total_hint: 8,
  });
});

test('CardMode has Normal | Agent | System and rejects Split', () => {
  assert.deepEqual(CARD_MODES, ['Normal', 'Agent', 'System']);
  assert.equal(CardModeSchema.safeParse('Split').success, false);
  for (const mode of CARD_MODES) {
    assert.equal(CardModeSchema.parse(mode), mode);
  }
});

test('all enums match schemas/api-v1 JSON Schema definitions', () => {
  const errorSchema = readJson('error.schema.json');
  const errorDefs = errorSchema.$defs as Record<string, { enum: string[] }>;
  assert.deepEqual(ERROR_CODES, errorDefs.ErrorCode.enum);
  for (const code of ERROR_CODES) {
    assert.equal(ErrorCodeSchema.parse(code), code);
  }

  const enumsSchema = readJson('enums.schema.json');
  const defs = enumsSchema.$defs as Record<string, { enum: string[] }>;
  assert.deepEqual(USER_ROLES, defs.UserRole.enum);
  assert.deepEqual(APP_MODES, defs.AppMode.enum);
  assert.deepEqual(CARD_MODES, defs.CardMode.enum);
  assert.deepEqual(SETTINGS_SECTION_IDS, defs.SettingsSectionId.enum);
  assert.deepEqual(CLI_PROVIDER_IDS, defs.CliProviderId.enum);

  assert.equal(SETTINGS_SECTION_IDS.length, 17);
  assert.equal(CLI_PROVIDER_IDS.length, 8);

  for (const role of USER_ROLES) assert.equal(UserRoleSchema.parse(role), role);
  for (const mode of APP_MODES) assert.equal(AppModeSchema.parse(mode), mode);
  for (const sec of SETTINGS_SECTION_IDS) {
    assert.equal(SettingsSectionIdSchema.parse(sec), sec);
  }
  for (const cli of CLI_PROVIDER_IDS) {
    assert.equal(CliProviderIdSchema.parse(cli), cli);
  }

  const envSchema = readJson('envelope.schema.json');
  assert.deepEqual(envSchema.required, ['ok', 'data', 'error', 'request_id']);
});

test('AppErrorSchema rejects invalid status codes and retry_after_ms', () => {
  const base = {
    code: 'RateLimited',
    message: 'slow down',
    remediation_action: 'retry_later',
    retryable: true,
    http_status: 429,
    retry_after_ms: 1500,
  };
  assert.equal(AppErrorSchema.safeParse(base).success, true);
  assert.equal(
    AppErrorSchema.safeParse({ ...base, http_status: 99 }).success,
    false,
  );
  assert.equal(
    AppErrorSchema.safeParse({ ...base, retry_after_ms: -1 }).success,
    false,
  );
  assert.equal(
    AppErrorSchema.safeParse({ ...base, code: 'UnknownCode' }).success,
    false,
  );
});
