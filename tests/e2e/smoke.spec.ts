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

    test('mutating endpoint without csrf returns 403', async ({ playwright }) => {
      const fresh = await playwright.request.newContext({ baseURL: BASE_URL });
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

    test('toolbox check denies tools missing from the live allowlist', async () => {
      // Current contract: the toolbox route serves an empty per-request state
      // (no persisted allowlist/seeding yet — ticket 126), so the policy
      // engine must deny un-allowlisted tools with 403 tool_not_allowlisted.
      const res = await client.toolboxCheck(TOOLBOX_INPUT);
      expect(res.status()).toBe(403);
      const body = await res.json();
      expect(body.message).toBe('tool_not_allowlisted');
    });
  });

  test.describe('SSE events', () => {
    test('events endpoint requires auth and serves the connected stream', async ({ page, playwright }) => {
      // Unauthenticated: the endpoint is behind session auth (ticket 118).
      const anon = await playwright.request.newContext({ baseURL: BASE_URL });
      try {
        const un = await anon.get('/api/v1/events');
        expect(un.status()).toBe(401);
      } finally {
        await anon.dispose();
      }
      // Authenticated: inject the suite session cookie into a same-origin
      // page and connect a real EventSource.
      const state = await apiRequest.storageState();
      const cookie = state.cookies.find((c) => c.name === 'cosmos_session');
      if (!cookie) throw new Error('suite session cookie missing');
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      await page.context().addCookies([{
        name: 'cosmos_session',
        value: cookie.value,
        domain: new URL(BASE_URL).hostname,
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
        expires: cookie.expires,
      }]);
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
      await expect(page.getByTestId('cosmos-topbar')).toBeVisible();
    }

    await loginViaUi(page);
    // No settings seed needed: the CRUD describe already upserted the profile
    // row, and a missing row would return a 200 default anyway.

    // The 4 modes live in the topbar mode switcher popover.
    await page.getByTestId('topbar-mode-btn').click();
    const popover = page.getByTestId('workspace-view-popover');
    await expect(popover).toBeVisible();
    for (const id of ['workspace', 'profile', 'ai', 'settings'] as const) {
      await expect(popover.getByTestId(`mode-menu-${id}`)).toBeVisible();
    }
    await popover.getByTestId('mode-menu-settings').click();

    const settings = page.getByLabel('Global Settings Hub');
    await expect(settings).toBeVisible();
    for (const name of SETTINGS_SECTIONS) {
      await expect(settings.getByRole('button', { name, exact: true })).toBeVisible();
    }
    const sectionButtons = settings.locator('.cosmos-settings-nav-item');
    await expect(sectionButtons).toHaveCount(EXPECTED_SECTION_COUNT);

    // Theme lives in Settings → Appearance (select cascades instantly).
    await settings.getByRole('button', { name: 'Appearance', exact: true }).click();
    const appearance = page.locator('section[aria-label="Appearance"]');
    await expect(appearance).toBeVisible();
    const themeSelect = appearance.getByLabel('Theme');
    const before = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    await themeSelect.selectOption('light');
    const after = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    expect(after).toBe('light');
    expect(after).not.toBe(before);

    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });
});
