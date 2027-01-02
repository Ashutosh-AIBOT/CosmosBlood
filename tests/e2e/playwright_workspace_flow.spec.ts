import { test, expect } from '@playwright/test';

// Legacy spec against the retired /login + /workspace/cards UI routes.
// Workspace git/fs is covered by blood tests. Superseded by full_stack.spec.ts,
// the authoritative live gate. Realignment tracked in ticket 125.
test.skip(true, 'legacy contract — tracked in ticket 125');

test('workspace: write, read, search, git', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  
  // Write a card
  await page.goto('/workspace/cards');
  await page.fill('input[name="title"]', 'Test Card');
  await page.fill('textarea[name="content"]', 'Test content');
  await page.click('button[type="submit"]');
  await expect(page.locator('.card-title')).toContainText('Test Card');
  
  // Search
  await page.fill('input[name="search"]', 'Test Card');
  await page.press('input[name="search"]', 'Enter');
  await expect(page.locator('.search-result')).toContainText('Test Card');
  
  // Git panel
  await page.click('button[data-action="git-panel"]');
  await expect(page.locator('.git-status')).toBeVisible();
});