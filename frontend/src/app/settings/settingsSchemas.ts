import type { SettingsSectionKey } from '../../modes/settings/settingsCatalog.ts';
import { SETTINGS_CATALOG } from '../../modes/settings/settingsCatalog.ts';

export type SettingsFieldKind = 'text' | 'toggle' | 'select' | 'secret';

export interface SettingsFieldSchema {
  key: string;
  label: string;
  kind: SettingsFieldKind;
  options?: readonly string[];
  defaultValue: string | boolean;
}

export interface SettingsSectionSchema {
  id: SettingsSectionKey;
  title: string;
  fields: readonly SettingsFieldSchema[];
}

const SCHEMAS: readonly SettingsSectionSchema[] = [
  {
    id: 'profile',
    title: 'Profile',
    fields: [
      { key: 'display_name', label: 'Display name', kind: 'text', defaultValue: '' },
      { key: 'email', label: 'Email', kind: 'text', defaultValue: '' },
      { key: 'bio', label: 'Bio', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'services',
    title: 'Services',
    fields: [
      { key: 'sync_enabled', label: 'Sync enabled', kind: 'toggle', defaultValue: false },
      { key: 'sync_provider', label: 'Sync provider', kind: 'select', options: ['none', 's3', 'webdav'], defaultValue: 'none' },
      { key: 'sync_endpoint', label: 'Sync endpoint', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'ai-accounts',
    title: 'AI accounts',
    fields: [
      { key: 'default_provider', label: 'Default provider', kind: 'text', defaultValue: '' },
      { key: 'auto_fallback', label: 'Auto fallback', kind: 'toggle', defaultValue: true },
      { key: 'api_key', label: 'API key', kind: 'secret', defaultValue: '' },
    ],
  },
  {
    id: 'browser',
    title: 'Browser',
    fields: [
      { key: 'default_engine', label: 'Engine', kind: 'select', options: ['chromium', 'blood'], defaultValue: 'chromium' },
      { key: 'headless', label: 'Headless', kind: 'toggle', defaultValue: false },
      { key: 'homepage', label: 'Homepage', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'mcp-servers',
    title: 'MCP servers',
    fields: [
      { key: 'mcp_enabled', label: 'MCP enabled', kind: 'toggle', defaultValue: true },
      { key: 'approval_mode', label: 'Default approval mode', kind: 'select', options: ['Review', 'Auto', 'Yolo'], defaultValue: 'Review' },
      { key: 'default_server', label: 'Default server', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'plugins-skills',
    title: 'Plugins & skills',
    fields: [
      { key: 'plugins_enabled', label: 'Plugins enabled', kind: 'toggle', defaultValue: true },
      { key: 'auto_update', label: 'Auto update', kind: 'toggle', defaultValue: false },
      { key: 'marketplace_url', label: 'Marketplace URL', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'secrets',
    title: 'Secrets',
    fields: [
      { key: 'vault_enabled', label: 'Vault enabled', kind: 'toggle', defaultValue: true },
      { key: 'reveal_timeout_sec', label: 'Reveal timeout (sec)', kind: 'text', defaultValue: '30' },
      { key: 'master_key_hint', label: 'Master key hint', kind: 'secret', defaultValue: '' },
    ],
  },
  {
    id: 'users-access',
    title: 'Users & access',
    fields: [
      { key: 'allow_registration', label: 'Allow registration', kind: 'toggle', defaultValue: false },
      { key: 'default_role', label: 'Default role', kind: 'select', options: ['Member', 'Viewer', 'Admin'], defaultValue: 'Member' },
      { key: 'invite_required', label: 'Invite required', kind: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'connected-servers',
    title: 'Connected servers',
    fields: [
      { key: 'auto_reconnect', label: 'Auto reconnect', kind: 'toggle', defaultValue: true },
      { key: 'heartbeat_sec', label: 'Heartbeat (sec)', kind: 'text', defaultValue: '30' },
      { key: 'primary_server', label: 'Primary server', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'remote-control',
    title: 'Remote Control',
    fields: [
      { key: 'remote_enabled', label: 'Remote enabled', kind: 'toggle', defaultValue: false },
      { key: 'require_approval', label: 'Require approval', kind: 'toggle', defaultValue: true },
      { key: 'relay_url', label: 'Relay URL', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'costs',
    title: 'Costs',
    fields: [
      { key: 'budget_limit', label: 'Budget limit', kind: 'text', defaultValue: '' },
      { key: 'alert_threshold', label: 'Alert threshold', kind: 'text', defaultValue: '80' },
      { key: 'hard_stop', label: 'Hard stop on limit', kind: 'toggle', defaultValue: false },
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    fields: [
      { key: 'desktop_notifications', label: 'Desktop notifications', kind: 'toggle', defaultValue: true },
      { key: 'sound', label: 'Sound', kind: 'toggle', defaultValue: false },
      { key: 'digest_email', label: 'Digest email', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'chat',
    title: 'Chat',
    fields: [
      { key: 'stream_responses', label: 'Stream responses', kind: 'toggle', defaultValue: true },
      { key: 'show_timestamps', label: 'Show timestamps', kind: 'toggle', defaultValue: true },
      { key: 'default_mode', label: 'Default mode', kind: 'select', options: ['Agent', 'Ask', 'Edit'], defaultValue: 'Agent' },
      { key: 'reply_style', label: 'Reply style', kind: 'select', options: ['balanced', 'concise', 'detailed'], defaultValue: 'balanced' },
      { key: 'next_steps', label: 'Suggest next steps', kind: 'toggle', defaultValue: true },
      { key: 'unrelated_task', label: 'Flag unrelated tasks', kind: 'toggle', defaultValue: false },
      { key: 'goal_plan_off', label: 'Disable goal planning', kind: 'toggle', defaultValue: false },
      { key: 'suggest_learning_off', label: 'Disable learning suggestions', kind: 'toggle', defaultValue: false },
      { key: 'track_steps_off', label: 'Hide step tracking', kind: 'toggle', defaultValue: false },
      { key: 'idle_compaction_off', label: 'Disable idle compaction', kind: 'toggle', defaultValue: false },
      { key: 'compact_early_on', label: 'Compact context early', kind: 'toggle', defaultValue: false },
      { key: 'show_thinking', label: 'Show thinking blocks', kind: 'toggle', defaultValue: true },
      { key: 'show_tools', label: 'Show tool activity', kind: 'toggle', defaultValue: true },
      { key: 'show_turn_rail', label: 'Show turn navigation rail', kind: 'toggle', defaultValue: true },
    ],
  },
  {
    id: 'voice',
    title: 'Voice',
    fields: [
      { key: 'voice_enabled', label: 'Voice enabled', kind: 'toggle', defaultValue: false },
      { key: 'show_microphone', label: 'Show microphone button', kind: 'toggle', defaultValue: true },
      { key: 'voice_language', label: 'Voice language', kind: 'select', options: ['auto', 'en', 'hi', 'es', 'fr', 'de'], defaultValue: 'auto' },
      { key: 'input_device', label: 'Input device', kind: 'text', defaultValue: '' },
      { key: 'wake_word', label: 'Wake word', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'appearance',
    title: 'Appearance',
    fields: [
      { key: 'theme', label: 'Theme', kind: 'select', options: ['dark', 'light', 'system'], defaultValue: 'dark' },
      { key: 'density', label: 'Density', kind: 'select', options: ['compact', 'comfortable', 'roomy'], defaultValue: 'comfortable' },
      { key: 'radius', label: 'Corner radius', kind: 'select', options: ['sharp', 'default', 'rounded'], defaultValue: 'default' },
      { key: 'font_size', label: 'Base font size', kind: 'select', options: ['13px', '14px', '15px', '16px'], defaultValue: '14px' },
      { key: 'reduced_motion', label: 'Reduced motion', kind: 'toggle', defaultValue: false },
    ],
  },
  {
    id: 'about',
    title: 'About',
    fields: [
      { key: 'channel', label: 'Release channel', kind: 'select', options: ['stable', 'beta', 'nightly'], defaultValue: 'stable' },
      { key: 'telemetry', label: 'Telemetry', kind: 'toggle', defaultValue: false },
      { key: 'install_id', label: 'Install ID', kind: 'text', defaultValue: '' },
    ],
  },
  {
    id: 'system-maintenance',
    title: 'System & Maintenance',
    fields: [
      { key: 'auto_update', label: 'Auto update', kind: 'toggle', defaultValue: true },
      { key: 'log_level', label: 'Log level', kind: 'select', options: ['info', 'warn', 'error', 'debug'], defaultValue: 'info' },
      { key: 'backup_path', label: 'Backup path', kind: 'text', defaultValue: '' },
    ],
  },
] as const;

const SCHEMA_BY_ID = new Map<SettingsSectionKey, SettingsSectionSchema>(
  SCHEMAS.map((schema) => [schema.id, schema]),
);

export function listSettingsSchemas(): readonly SettingsSectionSchema[] {
  return SCHEMAS;
}

export function getSettingsSchema(section: SettingsSectionKey): SettingsSectionSchema {
  return SCHEMA_BY_ID.get(section) ?? SCHEMAS[0];
}

export function defaultValuesForSection(section: SettingsSectionKey): Record<string, string | boolean> {
  const schema = getSettingsSchema(section);
  const out: Record<string, string | boolean> = {};
  for (const field of schema.fields) {
    out[field.key] = field.defaultValue;
  }
  return out;
}

export function validateCatalogCoverage(): string[] {
  const issues: string[] = [];
  const schemaIds = SCHEMAS.map((s) => s.id);
  const catalogIds = SETTINGS_CATALOG.map((s) => s.id);
  if (schemaIds.length !== catalogIds.length) {
    issues.push(`schema_count:${schemaIds.length}:catalog_count:${catalogIds.length}`);
  }
  const seen = new Set<string>();
  for (const id of schemaIds) {
    if (seen.has(id)) issues.push(`duplicate_schema:${id}`);
    seen.add(id);
  }
  for (const id of catalogIds) {
    if (!SCHEMA_BY_ID.has(id)) issues.push(`missing_schema:${id}`);
  }
  for (const schema of SCHEMAS) {
    const keys = new Set<string>();
    for (const field of schema.fields) {
      if (keys.has(field.key)) issues.push(`duplicate_field:${schema.id}:${field.key}`);
      keys.add(field.key);
    }
  }
  return issues;
}
