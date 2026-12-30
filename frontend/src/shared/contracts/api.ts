// Pure TypeScript mirror of packages/contracts (cosmos.contracts) wire format.
// Zero runtime deps so it runs before frontend/package.json is created.

export const ERROR_CODES = [
  'ValidationFailed', 'Unauthorized', 'Forbidden', 'NotFound', 'Conflict',
  'RateLimited', 'UnsupportedCapability', 'ResourceLimitExceeded',
  'UpstreamUnavailable', 'InternalError',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const USER_ROLES = ['Owner', 'Admin', 'Member', 'Viewer', 'ExternalMcp'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const APP_MODES = ['Advanced', 'Profile', 'Ai', 'Settings'] as const;
export type AppMode = (typeof APP_MODES)[number];

// CardMode intentionally excludes Split: split_enabled is an independent bool.
export const CARD_MODES = ['Normal', 'Agent', 'System'] as const;
export type CardMode = (typeof CARD_MODES)[number];

export const SETTINGS_SECTION_IDS = [
  'Profile', 'Services', 'AiAccounts', 'Browser', 'McpServers',
  'PluginsSkills', 'Secrets', 'UsersAccess', 'ConnectedServers',
  'RemoteControl', 'Costs', 'Notifications', 'Chat', 'Voice',
  'Appearance', 'About', 'SystemMaintenance',
] as const;
export type SettingsSectionId = (typeof SETTINGS_SECTION_IDS)[number];

export const CLI_PROVIDER_IDS = [
  'Claude', 'Codex', 'CursorAgent', 'Pi', 'Muse', 'Agy', 'Opencode', 'Kilo',
] as const;
export type CliProviderId = (typeof CLI_PROVIDER_IDS)[number];

export interface AppError {
  code: ErrorCode;
  message: string;
  remediation_action: string;
  retryable: boolean;
  http_status: number;
  retry_after_ms: number | null;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T | null;
  error: AppError | null;
  request_id: string;
}

export interface PaginatedResult<T> {
  items: T[];
  next_cursor: string | null;
  total_hint: number | null;
}

export type ParseResult<T> = { success: true; data: T } | { success: false; error: string };

export interface ContractValidator<T> {
  safeParse(input: unknown): ParseResult<T>;
  parse(input: unknown): T;
}

function makeValidator<T>(check: (input: unknown) => ParseResult<T>): ContractValidator<T> {
  return {
    safeParse: check,
    parse(input: unknown): T {
      const res = check(input);
      if (!res.success) throw new Error(res.error);
      return res.data;
    },
  };
}

function enumValidator<T extends string>(name: string, values: readonly T[]): ContractValidator<T> {
  const allowed = new Set<string>(values);
  return makeValidator<T>((input) => {
    if (typeof input !== 'string' || !allowed.has(input)) {
      return { success: false, error: `Invalid ${name}: ${String(input)}` };
    }
    return { success: true, data: input as T };
  });
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

export const ErrorCodeSchema = enumValidator('ErrorCode', ERROR_CODES);
export const UserRoleSchema = enumValidator('UserRole', USER_ROLES);
export const AppModeSchema = enumValidator('AppMode', APP_MODES);
export const CardModeSchema = enumValidator('CardMode', CARD_MODES);
export const SettingsSectionIdSchema = enumValidator('SettingsSectionId', SETTINGS_SECTION_IDS);
export const CliProviderIdSchema = enumValidator('CliProviderId', CLI_PROVIDER_IDS);

export const AppErrorSchema: ContractValidator<AppError> = makeValidator((input) => {
  if (!isPlainObject(input)) return { success: false, error: 'AppError must be an object' };
  const code = ErrorCodeSchema.safeParse(input.code);
  if (!code.success) return code;
  if (typeof input.message !== 'string') return { success: false, error: 'AppError.message must be a string' };
  if (typeof input.remediation_action !== 'string') {
    return { success: false, error: 'AppError.remediation_action must be a string' };
  }
  if (typeof input.retryable !== 'boolean') return { success: false, error: 'AppError.retryable must be a boolean' };
  if (typeof input.http_status !== 'number' || !Number.isInteger(input.http_status) || input.http_status < 100 || input.http_status > 599) {
    return { success: false, error: 'AppError.http_status must be an integer 100..599' };
  }
  if (input.retry_after_ms !== null && !isNonNegInt(input.retry_after_ms)) {
    return { success: false, error: 'AppError.retry_after_ms must be null or non-negative integer' };
  }
  return {
    success: true,
    data: {
      code: code.data,
      message: input.message,
      remediation_action: input.remediation_action,
      retryable: input.retryable,
      http_status: input.http_status,
      retry_after_ms: input.retry_after_ms,
    },
  };
});

export function createApiEnvelopeSchema<T>(dataSchema: ContractValidator<T>): ContractValidator<ApiEnvelope<T>> {
  return makeValidator((input) => {
    if (!isPlainObject(input)) return { success: false, error: 'ApiEnvelope must be an object' };
    if (typeof input.ok !== 'boolean') return { success: false, error: 'ApiEnvelope.ok must be a boolean' };
    if (typeof input.request_id !== 'string') return { success: false, error: 'ApiEnvelope.request_id must be a string' };
    let data: T | null = null;
    if (input.data !== null) {
      const parsed = dataSchema.safeParse(input.data);
      if (!parsed.success) return parsed;
      data = parsed.data;
    }
    let error: AppError | null = null;
    if (input.error !== null) {
      const parsed = AppErrorSchema.safeParse(input.error);
      if (!parsed.success) return parsed;
      error = parsed.data;
    }
    return { success: true, data: { ok: input.ok, data, error, request_id: input.request_id } };
  });
}

export function createPaginatedResultSchema<T>(itemSchema: ContractValidator<T>): ContractValidator<PaginatedResult<T>> {
  return makeValidator((input) => {
    if (!isPlainObject(input)) return { success: false, error: 'PaginatedResult must be an object' };
    if (!Array.isArray(input.items)) return { success: false, error: 'PaginatedResult.items must be an array' };
    const items: T[] = [];
    for (const raw of input.items) {
      const parsed = itemSchema.safeParse(raw);
      if (!parsed.success) return parsed;
      items.push(parsed.data);
    }
    if (input.next_cursor !== null && typeof input.next_cursor !== 'string') {
      return { success: false, error: 'PaginatedResult.next_cursor must be string or null' };
    }
    if (input.total_hint !== null && !isNonNegInt(input.total_hint)) {
      return { success: false, error: 'PaginatedResult.total_hint must be non-negative int or null' };
    }
    return { success: true, data: { items, next_cursor: input.next_cursor, total_hint: input.total_hint } };
  });
}
