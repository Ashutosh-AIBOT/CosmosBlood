import { test, expect } from '@playwright/test';

const BASE_URL = process.env.COSMOS_BASE_URL ?? 'http://127.0.0.1:8080';
const CANONICAL_CLIS = [
  'kilo',
  'opencode',
  'claude',
  'codex',
  'gemini',
  'qwen',
  'warp',
  'pi',
] as const;
const MODE_LABELS = ['Workspace', 'Profile', 'AI', 'Settings'] as const;
const EXPECTED_SECTION_COUNT = 17;
const SETTINGS_SECTIONS = [
  'Profile',
  'Services',
  'AI Accounts',
  'Browser',
  'MCP Servers',
  'Plugins & Skills',
  'Secrets & Vault',
  'Users & Access',
  'Connected Servers',
  'Remote Control',
  'Costs & Usage',
  'Notifications',
  'Chat',
  'Voice',
  'Appearance',
  'About',
  'System & Maintenance',
] as const;

test.describe('Cosmos live smoke', () => {
  test('health endpoint returns ok status', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/health`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
  });

  test('auth status reports honest initialization/authentication fields', async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/v1/auth/status`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(typeof body.initialized).toBe('boolean');
    expect(typeof body.authenticated).toBe('boolean');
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

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });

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
    await expect(settings.getByRole('button', { name: 'System & Maintenance', exact: true })).toBeVisible();
    const sectionButtons = settings.locator('button');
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
