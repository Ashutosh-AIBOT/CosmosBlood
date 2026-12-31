import { type APIRequestContext, type APIResponse } from '@playwright/test';

export const BASE_URL = process.env.COSMOS_BASE_URL ?? 'http://127.0.0.1:8080';

export interface TestUser {
  email: string;
  password: string;
  display_name?: string;
}

export interface AuthSession {
  authenticated: boolean;
  csrf_token: string;
  user?: { id: string; tenant_id: string; email: string; display_name: string; role: string };
}

export class ApiClient {
  private readonly request: APIRequestContext;
  private readonly baseURL: string;
  private csrf_token: string | null = null;

  constructor(request: APIRequestContext, baseURL: string = BASE_URL) {
    this.request = request;
    this.baseURL = baseURL;
  }

  setCsrfToken(token: string) {
    this.csrf_token = token;
  }

  getCsrfToken(): string | null {
    return this.csrf_token;
  }

  private headers(csrf?: string): Record<string, string> {
    const h: Record<string, string> = {};
    if (csrf) h['x-cosmos-csrf'] = csrf;
    else if (this.csrf_token) h['x-cosmos-csrf'] = this.csrf_token;
    return h;
  }

  async get(path: string, init?: { headers?: Record<string, string> }): Promise<APIResponse> {
    return this.request.get(`${this.baseURL}${path}`, init);
  }

  async post(path: string, init?: { data?: unknown; headers?: Record<string, string> }): Promise<APIResponse> {
    return this.request.post(`${this.baseURL}${path}`, init);
  }

  async put(path: string, init?: { data?: unknown; headers?: Record<string, string> }): Promise<APIResponse> {
    return this.request.put(`${this.baseURL}${path}`, init);
  }

  async register(user: TestUser): Promise<APIResponse> {
    return this.post('/api/v1/auth/register', { data: user });
  }

  async login(user: TestUser): Promise<APIResponse> {
    return this.post('/api/v1/auth/login', { data: { email: user.email, password: user.password } });
  }

  async logout(): Promise<APIResponse> {
    return this.post('/api/v1/auth/logout', { headers: this.headers() });
  }

  async me(): Promise<{ status: number; body: AuthSession }> {
    const res = await this.get('/api/v1/auth/me');
    const body = (await res.json()) as AuthSession;
    if (body.csrf_token) this.csrf_token = body.csrf_token;
    return { status: res.status(), body };
  }

  async authStatus(): Promise<APIResponse> {
    return this.get('/api/v1/auth/status');
  }

  async health(): Promise<APIResponse> {
    return this.get('/health');
  }

  async cliRegistry(): Promise<APIResponse> {
    return this.get('/api/v1/cli-registry/detect');
  }

  async settingsSections(): Promise<APIResponse> {
    return this.get('/api/v1/settings/sections');
  }

  async mcpStatus(): Promise<APIResponse> {
    return this.get('/api/v1/mcp/status');
  }

  async toolboxCheck(input: { tool_key: string; args_text: string; requested_output_bytes?: number }): Promise<APIResponse> {
    return this.post('/api/v1/toolbox/check', { data: input, headers: this.headers() });
  }

  async getCosts(scopeId: string): Promise<APIResponse> {
    return this.get(`/api/v1/costs?scope_id=${encodeURIComponent(scopeId)}`);
  }

  async createCost(entry: {
    id: string;
    scope_id: string;
    project_label: string;
    owner_user_id: string;
    provider: string;
    model_id: string;
    total_cost_microusd: number;
    source: 'Provider' | 'Estimated';
    billing: 'ApiKey' | 'Subscription';
  }): Promise<APIResponse> {
    return this.post('/api/v1/costs', { data: entry, headers: this.headers() });
  }

  async getKnowledge(scopeId: string): Promise<APIResponse> {
    return this.get(`/api/v1/knowledge?scope_id=${encodeURIComponent(scopeId)}`);
  }

  async createKnowledgeItem(item: {
    id: string;
    scope_id: string;
    person_id: string;
    kind: 'News' | 'Important' | 'Critical';
    age_days: number;
    title: string;
    summary: string;
    score: number;
    trust?: string;
  }): Promise<APIResponse> {
    return this.post('/api/v1/knowledge', { data: item, headers: this.headers() });
  }

  async upsertSetting(section: string, payload_json: string, expected_revision = 0): Promise<APIResponse> {
    return this.put(`/api/v1/settings/${section}`, {
      data: { payload_json, expected_revision },
      headers: this.headers(),
    });
  }

  async getSetting(section: string): Promise<APIResponse> {
    return this.get(`/api/v1/settings/${section}`);
  }

  async getNotifications(scopeId: string): Promise<APIResponse> {
    return this.get(`/api/v1/notifications?scope_id=${encodeURIComponent(scopeId)}`);
  }

  async createNotification(input: {
    notif_id: string;
    scope_id: string;
    title: string;
    body: string;
    urgency: 'Critical' | 'Low' | 'Normal';
  }): Promise<APIResponse> {
    return this.post('/api/v1/notifications', { data: input, headers: this.headers() });
  }

  async createReport(input: {
    id: string;
    scope_id: string;
    card_id: string;
    source: string;
    kind: string;
    status: string;
    title: string;
    timestamp_ms: number;
    day: string;
  }): Promise<APIResponse> {
    return this.post('/api/v1/reports/journal', { data: input, headers: this.headers() });
  }

  async getReport(scopeId: string, day: string): Promise<APIResponse> {
    return this.get(`/api/v1/reports/journal?scope_id=${encodeURIComponent(scopeId)}&day=${encodeURIComponent(day)}`);
  }

  async scraperValidate(url: string): Promise<APIResponse> {
    return this.post('/api/v1/scraper/validate', { data: { url }, headers: this.headers() });
  }
}

export async function loginAs(client: ApiClient, user: TestUser): Promise<AuthSession> {
  const loginRes = await client.login(user);
  if (loginRes.status() !== 200) {
    const body = await loginRes.json().catch(() => ({}));
    throw new Error(`login failed (${loginRes.status()}): ${JSON.stringify(body)}`);
  }
  const { status, body } = await client.me();
  if (status !== 200 || !body.authenticated) {
    throw new Error(`me failed (${status}): ${JSON.stringify(body)}`);
  }
  if (!body.csrf_token) {
    throw new Error('me response missing csrf_token');
  }
  return body;
}

export async function registerAndLogin(client: ApiClient, user: TestUser): Promise<AuthSession> {
  const regRes = await client.register(user);
  if (regRes.status() !== 201) {
    const body = await regRes.json().catch(() => ({}));
    throw new Error(`register failed (${regRes.status()}): ${JSON.stringify(body)}`);
  }
  return loginAs(client, user);
}

export function expectJsonOk(res: APIResponse, expectedStatus: number) {
  expect(res.status()).toBe(expectedStatus);
}

export async function jsonBody(res: APIResponse): Promise<unknown> {
  return res.json();
}
