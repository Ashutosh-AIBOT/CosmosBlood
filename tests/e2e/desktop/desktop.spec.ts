import { test, expect, type Page, type ElectronApplication } from '@playwright/test';
import { _electron } from 'playwright';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

// Electron E2E (desktop track 097–101) is opt-in: it needs a local electron
// install and COSMOS_DESKTOP_E2E=1. Collection must never hard-fail here.
const nodeRequire = createRequire(import.meta.url);
let electronPath = '';
try {
  electronPath = nodeRequire.resolve('electron');
} catch {
  electronPath = '';
}
const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(here, '../../../apps/desktop');

test.skip(
  electronPath === '' || process.env.COSMOS_DESKTOP_E2E !== '1',
  'desktop electron E2E requires installed electron and COSMOS_DESKTOP_E2E=1 (tickets 097-101 held)',
);

const OWNER_USER = {
  email: 'owner@cosmos.local',
  password: 'CosmosOwner!234',
  display_name: 'Owner',
};

const MODE_LABELS = ['Workspace', 'Profile', 'AI', 'Settings'] as const;
const SETTINGS_SECTIONS = [
  'Profile', 'Services', 'AI accounts', 'Browser', 'MCP servers',
  'Plugins & skills', 'Secrets', 'Users & access', 'Connected servers',
  'Remote Control', 'Costs', 'Notifications', 'Chat', 'Voice',
  'Appearance', 'About', 'System & Maintenance',
];

let electronApp: ElectronApplication;
let page: Page;

test.describe.serial('Cosmos Desktop GUI', () => {
  test.beforeAll(async () => {
    electronApp = await _electron.launch({
      args: [appDir],
      env: { ...process.env, NODE_ENV: 'development' },
    });

    const windows = await electronApp.windows();
    page = windows[0] ?? (await electronApp.firstWindow());
    await page.waitForLoadState('domcontentloaded');
  });

  test.afterAll(async () => {
    await electronApp.close();
  });

  test.describe('Desktop Window', () => {
    test('window opens with correct title and size', async () => {
      const title = await page.title();
      expect(title).toBe('Cosmos Desktop');

      const size = page.viewportSize();
      expect(size?.width).toBeGreaterThanOrEqual(860);
      expect(size?.height).toBeGreaterThanOrEqual(560);
    });
  });

  test.describe('Login Screen', () => {
    test('auth gate screen is visible', async () => {
      await page.waitForTimeout(3000);
      const authGate = page.locator('[data-testid="auth-gate-screen"]');
      await expect(authGate).toBeVisible();
    });

    test('login form fields are visible', async () => {
      await page.waitForTimeout(3000);
      await expect(page.getByTestId('auth-identifier-input')).toBeVisible();
      await expect(page.getByTestId('auth-password-input')).toBeVisible();
      await expect(page.getByTestId('auth-submit-btn')).toBeVisible();
    });

    test('login with valid credentials', async () => {
      await page.waitForTimeout(3000);
      await page.getByTestId('auth-identifier-input').fill(OWNER_USER.email);
      await page.getByTestId('auth-password-input').fill(OWNER_USER.password);
      await page.getByTestId('auth-submit-btn').click();

      await page.waitForTimeout(3000);

      const authGate = page.locator('[data-testid="auth-gate-screen"]');
      await expect(authGate).not.toBeVisible();

      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await expect(nav).toBeVisible();
    });

    test('all mode buttons are visible', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await expect(nav).toBeVisible();

      for (const label of MODE_LABELS) {
        await expect(nav.getByRole('button', { name: label, exact: true })).toBeVisible();
      }
    });
  });

  test.describe('Mode Switching', () => {
    test('switch to Workspace mode', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'Workspace', exact: true }).click();
      await page.waitForTimeout(1000);
      await expect(nav.getByRole('button', { name: 'Workspace', exact: true })).toHaveAttribute(
        'aria-current', 'page'
      );
    });

    test('switch to Profile mode', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'Profile', exact: true }).click();
      await page.waitForTimeout(1000);
      await expect(nav.getByRole('button', { name: 'Profile', exact: true })).toHaveAttribute(
        'aria-current', 'page'
      );
    });

    test('switch to AI mode', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'AI', exact: true }).click();
      await page.waitForTimeout(1000);
      await expect(nav.getByRole('button', { name: 'AI', exact: true })).toHaveAttribute(
        'aria-current', 'page'
      );
    });

    test('switch to Settings mode', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'Settings', exact: true }).click();
      await page.waitForTimeout(2000);

      const settings = page.getByLabel('Global Settings Hub');
      await expect(settings).toBeVisible();

      for (const name of SETTINGS_SECTIONS) {
        await expect(settings.getByRole('button', { name, exact: true })).toBeVisible();
      }

      const sectionButtons = settings.locator('.cosmos-settings-nav button');
      await expect(sectionButtons).toHaveCount(17);
    });
  });

  test.describe('Theme Toggle', () => {
    test('theme toggle switches dark/light', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'Workspace', exact: true }).click();
      await page.waitForTimeout(1000);

      const themeToggle = page.getByRole('button', { name: /^(Dark|Light)$/ });
      await expect(themeToggle).toBeVisible();

      const before = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
      const labelBefore = (await themeToggle.textContent())?.trim() ?? '';

      await themeToggle.click();
      await page.waitForTimeout(1000);

      const after = await page.evaluate(() => document.documentElement.dataset.theme ?? '');
      const labelAfter = (await themeToggle.textContent())?.trim() ?? '';

      expect(after).not.toBe(before);
      expect(labelAfter).not.toBe(labelBefore);
      expect(['dark', 'light']).toContain(after);
    });
  });

  test.describe('CLI Registry', () => {
    test('CLI registry shows detected CLIs', async () => {
      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      await nav.getByRole('button', { name: 'Workspace', exact: true }).click();
      await page.waitForTimeout(2000);

      const cliSection = page.locator('text=AI CLI Registry');
      await expect(cliSection).toBeVisible();
    });
  });

  test.describe('Console Errors', () => {
    test('no console errors on main app', async () => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'assert') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        consoleErrors.push(String(err));
      });

      const nav = page.getByRole('navigation', { name: 'Cosmos modes' });
      for (const label of MODE_LABELS) {
        await nav.getByRole('button', { name: label, exact: true }).click();
        await page.waitForTimeout(1500);
      }

      await page.waitForTimeout(2000);
      expect(consoleErrors, `console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    });
  });
});