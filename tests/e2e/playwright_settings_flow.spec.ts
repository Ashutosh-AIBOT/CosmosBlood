import { test, expect } from '@playwright/test';

// Legacy spec against the retired /login + /settings/<section> UI routes.
// Superseded by full_stack.spec.ts (17 sections + settings hub coverage).
// Realignment tracked in ticket 125.
test.skip(true, 'legacy contract — tracked in ticket 125');

test('settings: save and reload all 17 sections', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  
  const sections = ['profile','services','ai-accounts','browser','mcp-servers','plugins-skills','secrets','users-access','connected-servers','remote-control','costs','notifications','chat','voice','appearance','about','system-maintenance'];
  for (const section of sections) {
    await page.goto(`/settings/${section}`);
    await page.fill('textarea[name="payload_json"]', JSON.stringify({ test: true }));
    await page.click('button[type="submit"]');
    await expect(page.locator('.save-status')).toContainText('saved');
  }
  
  // Reload and verify settings persist
  await page.goto('/settings/profile');
  await expect(page.locator('textarea[name="payload_json"]')).toContainValue('test');
});