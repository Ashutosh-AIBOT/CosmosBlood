export const OWNER_USER = {
  email: 'owner@cosmos.local',
  password: 'CosmosOwner!234',
  display_name: 'Owner',
};

export const SCOPE_ID = 'tenant-default';

export const DAY_ISO = '2026-12-31';

export const COST_ENTRY = {
  id: 'cost-e2e-001',
  scope_id: SCOPE_ID,
  project_label: 'e2e-smoke-project',
  owner_user_id: 'e2e-user',
  provider: 'nim',
  model_id: 'nemotron-3.5-super-vl-120b-a12b',
  total_cost_microusd: 1250,
  source: 'Provider' as const,
  billing: 'ApiKey' as const,
};

export const KNOWLEDGE_ITEM = {
  id: 'desk-e2e-001',
  scope_id: SCOPE_ID,
  person_id: 'e2e-smoke-person',
  kind: 'Important' as const,
  age_days: 1,
  title: 'E2E smoke knowledge item',
  summary: 'Created by the Playwright E2E smoke suite.',
  score: 5,
  trust: 'e2e-smoke',
};

export const NOTIFICATION_INPUT = {
  notif_id: 'notif-e2e-001',
  scope_id: SCOPE_ID,
  title: 'E2E smoke notification',
  body: 'Created by the Playwright E2E smoke suite.',
  urgency: 'Normal' as const,
};

export const REPORT_INPUT = {
  id: 'report-e2e-001',
  scope_id: SCOPE_ID,
  card_id: 'card-e2e-001',
  source: 'e2e-smoke',
  kind: 'task',
  status: 'done',
  title: 'E2E smoke report',
  timestamp_ms: 1798704000000,
  day: DAY_ISO,
};

export const SETTINGS_SECTION = 'profile';
export const SETTINGS_PAYLOAD = '{"theme":"dark","language":"en"}';

export const TOOLBOX_INPUT = {
  tool_key: 'blood.check',
  args_text: '--help',
  requested_output_bytes: 4096,
};

export const SCRAPER_URL = 'https://example.com';
