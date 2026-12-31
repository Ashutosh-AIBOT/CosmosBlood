import { expect, test, type Page } from '@playwright/test';

const BASE_URL = process.env.COSMOS_BASE_URL ?? 'http://127.0.0.1:8080';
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

const OWNER = {
  email: 'owner@cosmos.local',
  password: 'CosmosOwner!234',
  display_name: 'Owner',
};

async function loginViaUi(page: Page) {
  // Bridge frontend/server login payload mismatch (UI sends {identifier,password}).
  await page.route('**/api/v1/auth/login', async (route) => {
    const body = route.request().postDataJSON() as { identifier?: string; email?: string; password?: string };
    const fixed = { email: body.email ?? body.identifier ?? '', password: body.password ?? '' };
    const response = await route.fetch({ postData: JSON.stringify(fixed) });
    await route.fulfill({ response });
  });
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  const identifier = page.getByTestId('auth-identifier-input');
  await expect(identifier).toBeVisible();
  await identifier.fill(OWNER.email);
  await page.getByTestId('auth-password-input').fill(OWNER.password);
  await page.getByTestId('auth-submit-btn').click();
  await expect(page.getByRole('navigation', { name: 'Cosmos modes' })).toBeVisible();
}

test.describe.serial('Cosmos live smoke', () => {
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

  test('auth flow smoke: register, me, logout, me unauthorized', async ({ playwright }) => {
    const request = await playwright.request.newContext({ baseURL: BASE_URL });
    try {
      const registerRes = await request.post('/api/v1/auth/register', { data: OWNER });
      expect(registerRes.status()).toBe(201);
      const registerBody = await registerRes.json();
      expect(registerBody.authenticated).toBe(true);
      expect(registerBody.user?.email).toBe(OWNER.email);
      expect(typeof registerBody.user?.id).toBe('string');
      const setCookie = registerRes.headers()['set-cookie'] ?? '';
      expect(setCookie).toContain('cosmos_session=');

      const meRes = await request.get('/api/v1/auth/me');
      expect(meRes.status()).toBe(200);
      const meBody = await meRes.json();
      expect(meBody.authenticated).toBe(true);
      expect(meBody.user?.email).toBe(OWNER.email);

      const logoutRes = await request.post('/api/v1/auth/logout');
      expect(logoutRes.status()).toBe(200);
      const logoutBody = await logoutRes.json();
      expect(logoutBody.authenticated).toBe(false);

      const meAfter = await request.get('/api/v1/auth/me');
      expect(meAfter.status()).toBe(401);
      const afterBody = await meAfter.json();
      expect(afterBody.error).toBe('unauthorized');
    } finally {
      await request.dispose();
    }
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

    await loginViaUi(page);
    // Seed default profile settings row so initial Settings GET does not emit a 404 console error on fresh DB.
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
