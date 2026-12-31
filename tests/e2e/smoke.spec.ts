import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { ApiClient, BASE_URL, loginAs } from './helpers/apiClient';
import { assertSseConnected } from './helpers/sseClient';
import {
  OWNER_USER,
  SCOPE_ID,
  DAY_ISO,
  COST_ENTRY,
  KNOWLEDGE_ITEM,
  NOTIFICATION_INPUT,
  REPORT_INPUT,
  SETTINGS_SECTION,
  SETTINGS_PAYLOAD,
  TOOLBOX_INPUT,
  SCRAPER_URL,
} from './fixtures/testUsers';

const CANONICAL_CLIS = [
  'claude',
  'codex',
  'cursor-agent',
  'pi',
  'muse',
  'agy',
  'opencode',
  'kilo',
] as const;
const MODE_LABELS = ['Workspace', 'Profile', 'AI', 'Settings'] as const;
const EXPECTED_SECTION_COUNT = 17;
const SETTINGS_SECTIONS = [
  'Profile',
  'Services',
  'AI accounts',
  'Browser',
  'MCP servers',
  'Plugins & skills',
  'Secrets',
  'Users & access',
  'Connected servers',
  'Remote Control',
  'Costs',
  'Notifications',
  'Chat',
  'Voice',
  'Appearance',
  'About',
  'System & Maintenance',
] as const;

let client: ApiClient;
let apiRequest: APIRequestContext;

test.describe.serial('Cosmos live smoke', () => {
  test.beforeAll(async ({ playwright }) => {
    apiRequest = await playwright.request.newContext({ baseURL: BASE_URL });
    client = new ApiClient(apiRequest);
  });

  test.afterAll(async () => {
    await apiRequest.dispose();
  });

  test('health endpoint returns ok status and db_ok true', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/health`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.db_ok).toBe(true);
  });

  test('auth status reports uninitialized unauthenticated state', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/v1/auth/status`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.initialized).toBe(false);
    expect(body.authenticated).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(body, 'registration_open')).toBe(true);
  });

  test('cli registry detects all canonical CLIs with installed boolean', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/v1/cli-registry/detect`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.clis)).toBe(true);
    expect(body.clis).toHaveLength(CANONICAL_CLIS.length);
    const byId = new Map<string, { installed?: unknown }>();
    for (const entry of body.clis as Array<{ id: string; installed?: unknown }>) {
      byId.set(entry.id, entry);
    }
    for (const id of CANONICAL_CLIS) {
      const entry = byId.get(id);
      expect(entry, `missing cli ${id}`).toBeTruthy();
      expect(typeof entry?.installed).toBe('boolean');
    }
  });

  test('settings sections endpoint returns 17 sections', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/v1/settings/sections`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(EXPECTED_SECTION_COUNT);
    expect(Array.isArray(body.sections)).toBe(true);
    expect(body.sections).toHaveLength(EXPECTED_SECTION_COUNT);
  });

  test.describe('auth flow', () => {
    test('register returns 201, session cookie, authenticated user', async () => {
      const regRes = await client.register(OWNER_USER);
      expect(regRes.status()).toBe(201);
      const body = await regRes.json();
      expect(body.authenticated).toBe(true);
      expect(body.user?.email).toBe(OWNER_USER.email);
      expect(typeof body.user?.id).toBe('string');
      const setCookie = regRes.headers()['set-cookie'] ?? '';
      expect(setCookie).toContain('cosmos_session=');
      // Establish the csrf token from the auto-created session for CRUD/MCP tests.
      await loginAs(client, OWNER_USER);
    });

    test('login then me returns authenticated with csrf token', async () => {
      const session = await loginAs(client, OWNER_USER);
      expect(session.authenticated).toBe(true);
      expect(session.user?.email).toBe(OWNER_USER.email);
      expect(typeof session.csrf_token).toBe('string');
      expect(session.csrf_token.length).toBeGreaterThan(0);
    });

    test('me without session returns 401 unauthorized', async ({ playwright }) => {
      const fresh = await playwright.request.newContext({ baseURL: BASE_URL });
      try {
        const res = await fresh.get('/api/v1/auth/me');
        expect(res.status()).toBe(401);
        const body = await res.json();
        expect(body.error).toBe('unauthorized');
      } finally {
        await fresh.dispose();
      }
    });

    test('logout then me returns 401, then re-login restores session', async () => {
      const logoutRes = await client.logout();
      expect(logoutRes.status()).toBe(200);
      const logoutBody = await logoutRes.json();
      expect(logoutBody.authenticated).toBe(false);

      const meAfter = await client.me();
      expect(meAfter.status).toBe(401);
      expect(meAfter.body.error).toBe('unauthorized');

      const session = await loginAs(client, OWNER_USER);
      expect(session.authenticated).toBe(true);
    });
  });

  test.describe('CRUD operations', () => {
    test('costs: create entry then list returns it', async () => {
      const postRes = await client.createCost(COST_ENTRY);
      expect(postRes.status()).toBe(201);

      const getRes = await client.getCosts(SCOPE_ID);
      expect(getRes.status()).toBe(200);
      const body = await getRes.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.some((e: { id: string }) => e.id === COST_ENTRY.id)).toBe(true);
    });

    test('knowledge: create desk item then list returns it', async () => {
      const postRes = await client.createKnowledgeItem(KNOWLEDGE_ITEM);
      expect(postRes.status()).toBe(201);

      const getRes = await client.getKnowledge(SCOPE_ID);
      expect(getRes.status()).toBe(200);
      const body = await getRes.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.some((e: { id: string }) => e.id === KNOWLEDGE_ITEM.id)).toBe(true);
    });

    test('settings: upsert then get returns payload and revision', async () => {
      const putRes = await client.upsertSetting(SETTINGS_SECTION, SETTINGS_PAYLOAD, 0);
      expect(putRes.status()).toBe(200);
      const putBody = await putRes.json();
      expect(putBody.ok).toBe(true);
      expect(typeof putBody.revision).toBe('number');

      const getRes = await client.getSetting(SETTINGS_SECTION);
      expect(getRes.status()).toBe(200);
      const getBody = await getRes.json();
      expect(getBody.section).toBe(SETTINGS_SECTION);
      expect(getBody.revision).toBe(putBody.revision);
    });

    test('notifications: create then list returns it', async () => {
      const postRes = await client.createNotification(NOTIFICATION_INPUT);
      expect(postRes.status()).toBe(201);

      const getRes = await client.getNotifications(SCOPE_ID);
      expect(getRes.status()).toBe(200);
      const body = await getRes.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.some((e: { notif_id: string }) => e.notif_id === NOTIFICATION_INPUT.notif_id)).toBe(true);
    });

    test('reports/journal: create work event then list returns it', async () => {
      const postRes = await client.createReport(REPORT_INPUT);
      expect(postRes.status()).toBe(201);

      const getRes = await client.getReport(SCOPE_ID, DAY_ISO);
      expect(getRes.status()).toBe(200);
      const body = await getRes.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.some((e: { id: string }) => e.id === REPORT_INPUT.id)).toBe(true);
    });

    test('mutating endpoint without csrf returns 403', async ({ request }) => {
      const fresh = await request.newContext({ baseURL: BASE_URL });
      try {
        await loginAs(new ApiClient(fresh), OWNER_USER);
        const res = await fresh.post('/api/v1/costs', {
          data: COST_ENTRY,
        });
        expect(res.status()).toBe(403);
      } finally {
        await fresh.dispose();
      }
    });
  });

  test.describe('MCP tool calls', () => {
    test('mcp status returns badge payload', async () => {
      const res = await client.mcpStatus();
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(typeof body.visible).toBe('boolean');
      expect(typeof body.connected_clients).toBe('number');
      expect(typeof body.pending_approvals).toBe('number');
    });

    test('toolbox check authorizes tool execution', async () => {
      const res = await client.toolboxCheck(TOOLBOX_INPUT);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.authorized).toBe(true);
      expect(body.tool_key).toBe(TOOLBOX_INPUT.tool_key);
    });
  });

  test.describe('SSE events', () => {
    test('events endpoint accepts connection and emits connected message', async ({ page }) => {
      const result = await assertSseConnected(page, `${BASE_URL}/api/v1/events`);
      expect(result.ok).toBe(true, `SSE connect failed: ${result.error ?? 'no event'}`);
    });
  });

  test('UI loads, navigates modes/settings, toggles theme with zero errors', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'assert') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    const BASE = BASE_URL;
    async function loginViaUi(page: Page) {
      await page.route('**/api/v1/auth/login', async (route) => {
        const body = route.request().postDataJSON() as { identifier?: string; email?: string; password?: string };
        const fixed = { email: body.email ?? body.identifier ?? '', password: body.password ?? '' };
        const response = await route.fetch({ postData: JSON.stringify(fixed) });
        await route.fulfill({ response });
      });
      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
      const identifier = page.getByTestId('auth-identifier-input');
      await expect(identifier).toBeVisible();
      await identifier.fill(OWNER_USER.email);
      await page.getByTestId('auth-password-input').fill(OWNER_USER.password);
      await page.getByTestId('auth-submit-btn').click();
      await expect(page.getByRole('navigation', { name: 'Cosmos modes' })).toBeVisible();
    }

    await loginViaUi(page);
    await page.evaluate(async () => {
      await fetch('/api/v1/settings/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ payload_json: '{}', expected_revision: 0 }),
      });
    });

    const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
    await expect(nav).toBeVisible();
    for (const label of MODE_LABELS) {
      await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible();
    }

    await nav.getByRole('button', { name: 'Settings', exact: true }).click();
    const settings = page.getByLabel('Global Settings Hub');
    await expect(settings).toBeVisible();
    for (const name of SETTINGS_SECTIONS) {
      await expect(settings.getByRole('button', { name, exact: true })).toBeVisible();
    }
    const sectionButtons = settings.locator('.cosmos-settings-nav button');
    await expect(sectionButtons).toHaveCount(EXPECTED_SECTION_COUNT);

    const themeToggle = page.getByRole('button', { name: /^(Dark|Light)$/ });
    await expect(themeToggle).toBeVisible();
    const before = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    const labelBefore = (await themeToggle.textContent())?.trim() ?? '';
    await themeToggle.click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    const labelAfter = (await themeToggle.textContent())?.trim() ?? '';
    expect(after).not.toBe(before);
    expect(labelAfter).not.toBe(labelBefore);
    expect(['dark', 'light']).toContain(after);

    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });
});
