import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const BASE_URL = process.env.COSMOS_BASE_URL ?? 'http://127.0.0.1:8080';

const OWNER = {
  email: 'owner@cosmos.local',
  password: 'CosmosOwner!234',
};

const MODE_MENU_IDS = ['workspace', 'profile', 'ai', 'settings'] as const;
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

function extractSessionCookie(setCookie: string | string[] | undefined): string {
  const raw = Array.isArray(setCookie) ? setCookie.join(', ') : setCookie ?? '';
  const m = raw.match(/cosmos_session=([^;]*)/);
  return m ? `cosmos_session=${m[1]}` : '';
}

async function uiLogin(page: Page) {
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  const identifier = page.getByTestId('auth-identifier-input');
  await expect(identifier).toBeVisible();
  await identifier.fill(OWNER.email);
  await page.getByTestId('auth-password-input').fill(OWNER.password);
  await page.getByTestId('auth-submit-btn').click();
  // Post-login shell: the topbar (mode switcher + agent orb + hierarchy orbs).
  await expect(page.getByTestId('cosmos-topbar')).toBeVisible();
}

function trackErrors(page: Page) {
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
  return { consoleErrors, pageErrors };
}

function settingsSectionButton(page: Page, name: string) {
  return page.getByLabel('Global Settings Hub').getByRole('button', { name, exact: true });
}

test.describe.serial('full stack live API (zero route mocks)', () => {
  let api: APIRequestContext;
  let sessionCookie = '';
  let csrfToken = '';

  test.beforeAll(async ({ playwright }) => {
    api = await playwright.request.newContext({ baseURL: BASE_URL });
  });

  test.afterAll(async () => {
    await api.dispose();
  });

  test('GET /health -> 200, db_ok: true', async () => {
    const res = await api.get('/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.db_ok).toBe(true);
  });

  test('POST /api/v1/auth/register -> 201, cookie + csrf_token', async () => {
    const res = await api.post('/api/v1/auth/register', { data: OWNER });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.authenticated).toBe(true);
    expect(body.user?.email).toBe(OWNER.email);
    expect(typeof body.user?.id).toBe('string');
    sessionCookie = extractSessionCookie(res.headers()['set-cookie']);
    expect(sessionCookie).toContain('cosmos_session=');
    csrfToken = body.csrf_token ?? '';
    expect(typeof csrfToken).toBe('string');
    expect(csrfToken.length).toBeGreaterThan(0);
  });

  test('POST /api/v1/auth/login using "identifier" -> 200, cookie + csrf_token', async () => {
    const res = await api.post('/api/v1/auth/login', {
      data: { identifier: OWNER.email, password: OWNER.password },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.authenticated).toBe(true);
    expect(body.user?.email).toBe(OWNER.email);
    sessionCookie = extractSessionCookie(res.headers()['set-cookie']);
    expect(sessionCookie).toContain('cosmos_session=');
    csrfToken = body.csrf_token ?? '';
    expect(typeof csrfToken).toBe('string');
    expect(csrfToken.length).toBeGreaterThan(0);
  });

  test('PUT /api/v1/settings/appearance WITHOUT X-Cosmos-CSRF -> 403', async () => {
    const res = await api.put('/api/v1/settings/appearance', {
      data: { section: 'appearance', values: { theme: 'light' } },
      headers: { Cookie: sessionCookie },
    });
    expect(res.status()).toBe(403);
  });

  test('PUT /api/v1/settings/appearance WITH untrusted Origin -> 403', async () => {
    const res = await api.put('/api/v1/settings/appearance', {
      data: { section: 'appearance', values: { theme: 'light' } },
      headers: { Cookie: sessionCookie, Origin: 'https://evil.example' },
    });
    expect(res.status()).toBe(403);
  });

  test('PUT /api/v1/settings/appearance WITH valid cookie + X-Cosmos-CSRF -> 200, GET persists', async () => {
    const putRes = await api.put('/api/v1/settings/appearance', {
      data: { section: 'appearance', values: { theme: 'light' } },
      headers: { Cookie: sessionCookie, 'X-Cosmos-CSRF': csrfToken },
    });
    expect(putRes.status()).toBe(200);

    const getRes = await api.get('/api/v1/settings/appearance', {
      headers: { Cookie: sessionCookie },
    });
    expect(getRes.status()).toBe(200);
    const body = await getRes.json();
    expect(body.section).toBe('appearance');
  });

  test('POST /api/v1/auth/logout with valid CSRF -> me -> 401', async () => {
    const res = await api.post('/api/v1/auth/logout', {
      data: { all_sessions: false },
      headers: { Cookie: sessionCookie, 'X-Cosmos-CSRF': csrfToken },
    });
    expect(res.status()).toBe(200);

    const meRes = await api.get('/api/v1/auth/me', {
      headers: { Cookie: sessionCookie },
    });
    expect(meRes.status()).toBe(401);
    const body = await meRes.json();
    expect(body.error).toBe('unauthorized');
  });
});

test.describe.serial('full stack live UI (real Chromium, zero route mocks)', () => {
  test('toggles Dark/Light theme, data-theme flips cleanly', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);

    // Theme lives in Settings → Appearance (select cascades instantly).
    await page.getByTestId('topbar-mode-btn').click();
    await page.getByTestId('mode-menu-settings').click();
    const settings = page.getByLabel('Global Settings Hub');
    await expect(settings).toBeVisible();
    await settings.getByRole('button', { name: 'Appearance', exact: true }).click();
    const appearance = page.locator('section[aria-label="Appearance"]');
    await expect(appearance).toBeVisible();
    const themeSelect = appearance.getByLabel('Theme');
    await expect(themeSelect).toBeVisible();
    const before = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    await themeSelect.selectOption('light');
    const after = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
    expect(after).toBe('light');
    expect(after).not.toBe(before);

    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('Command Palette: Control+k opens, filter Appearance, Enter navigates, Escape closes', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);

    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog', { name: 'Command palette' });
    await expect(palette).toBeVisible();

    const input = page.getByPlaceholder('Jump to a mode, setting, or action...');
    await input.fill('Appearance');
    await expect(page.getByRole('option', { name: /^Appearance/ }).first()).toBeVisible();
    await input.press('Enter');

    await expect(page.getByLabel('Global Settings Hub')).toBeVisible();
    await expect(page.locator('.cosmos-settings-heading', { hasText: 'Appearance' })).toBeVisible();
    await expect(
      settingsSectionButton(page, 'Appearance'),
    ).toHaveAttribute('aria-current', 'page');

    await page.keyboard.press('Control+k');
    await expect(palette).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(palette).not.toBeVisible();

    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('renders 4 modes, CLI registry (8 CLIs), 17 settings sections, zero errors', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);

    // Seed the default profile settings row so the Settings panel GET returns 200 (not 404)
    // when the Settings panel mounts. full_stack runs first on a fresh DB, so an unconditional
    // PUT with expected_revision 0 creates the row (200) with no preceding 404. The settings
    // PUT requires X-Cosmos-CSRF.
    const csrfToken = await page.evaluate(async () => {
      const res = await fetch('/api/v1/auth/status', { credentials: 'same-origin' });
      const b = await res.json();
      return b.csrf_token ?? '';
    });
    await page.evaluate((token) => {
      return fetch('/api/v1/settings/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Cosmos-CSRF': token,
        },
        credentials: 'same-origin',
        body: JSON.stringify({ payload_json: '{}', expected_revision: 0 }),
      });
    }, csrfToken);

    // The 4 modes live in the topbar mode switcher popover.
    await page.getByTestId('topbar-mode-btn').click();
    const popover = page.getByTestId('workspace-view-popover');
    await expect(popover).toBeVisible();
    for (const id of MODE_MENU_IDS) {
      await expect(popover.getByTestId(`mode-menu-${id}`)).toBeVisible();
    }
    await popover.getByTestId('mode-menu-settings').click();

    const settings = page.getByLabel('Global Settings Hub');
    await expect(settings).toBeVisible();

    // CLI registry: the AI accounts section renders one card per detected CLI.
    await settings.getByRole('button', { name: 'AI accounts', exact: true }).click();
    const aiSection = page.locator('section[aria-label="AI accounts"]');
    await expect(aiSection).toBeVisible();
    await expect(aiSection.locator('.cli-card')).toHaveCount(8);
    await expect(aiSection.getByText(/CLIs detected/)).toBeVisible();

    // All 17 settings sections render in the hub nav.
    await settings.getByRole('button', { name: 'Profile', exact: true }).click();
    for (const name of SETTINGS_SECTIONS) {
      await expect(settings.getByRole('button', { name, exact: true })).toBeVisible();
    }
    const sectionButtons = settings.locator('.cosmos-settings-nav-item');
    await expect(sectionButtons).toHaveCount(EXPECTED_SECTION_COUNT);

    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('tools: follow-ups round-trip through the AI tool panel', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);
    await page.getByTestId('topbar-agent-orb').click();
    await expect(page.getByTestId('tool-open-followups')).toBeVisible();
    await page.getByTestId('tool-open-followups').click();
    await page.getByTestId('followup-add-input').fill('E2E follow-up round trip');
    await page.getByTestId('followup-add-btn').click();
    await expect(page.getByTestId('followup-row').first()).toContainText('E2E follow-up round trip');
    // Toggle done flips the item styling through the PATCH route (click +
    // auto-retrying assertion: the controlled checkbox re-renders after the
    // async patch completes).
    await page.getByTestId('followup-row').first().locator('input[type="checkbox"]').click();
    await expect(page.getByTestId('followup-row').first()).toHaveClass(/is-done/);
    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('tools: terminal session runs a real command end-to-end', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);
    await page.getByTestId('topbar-agent-orb').click();
    await page.getByTestId('tool-open-terminal').click();
    await page.getByTestId('terminal-session-start').click();
    await page.getByTestId('terminal-session-input').fill('echo pty-session-e2e');
    await page.getByTestId('terminal-session-send').click();
    // Real detached sh -i session: command executes, output drains via cursor.
    await expect(page.getByTestId('terminal-output')).toContainText('pty-session-e2e', { timeout: 20000 });
    await page.getByTestId('terminal-session-end').click();
    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('tools: browser capture runs a real CDP session', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackErrors(page);
    await uiLogin(page);
    await page.getByTestId('topbar-agent-orb').click();
    await page.getByTestId('tool-open-browser').click();
    await page.getByTestId('browser-url').fill('https://example.com');
    await page.getByTestId('browser-preview-btn').click();
    // Real headless chromium CDP session (launch → navigate → screenshot/title →
    // close): allow a generous timeout for chromium startup + fetch.
    await expect(page.getByTestId('browser-preview-img')).toBeVisible({ timeout: 60000 });
    // The title arrives over CDP — proof this is a real session, not a stub.
    await expect(page.getByTestId('browser-title')).toContainText('Example Domain');
    expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });
});
