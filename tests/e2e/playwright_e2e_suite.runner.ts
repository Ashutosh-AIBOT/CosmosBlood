import { test, expect } from '@playwright/test';

test('full E2E suite: all critical flows pass', async ({ page }) => {
  // 1. Register
  await page.goto('/register');
  await page.fill('input[name="email"]', 'e2e@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/login');
  
  // 2. Login
  await page.fill('input[name="email"]', 'e2e@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard');
  
  // 3. CSRF/Origin check
  const response = await page.request.post('http://127.0.0.1:8080/api/v1/auth/login', {
    headers: { Origin: 'http://evil.com' },
    data: { email: 'test@example.com', password: 'wrong' },
  });
  expect(response.status()).toBe(403);
  
  // 4. Settings save
  await page.goto('/settings/profile');
  await page.fill('textarea[name="payload_json"]', JSON.stringify({ theme: 'dark' }));
  await page.click('button[type="submit"]');
  await expect(page.locator('.save-status')).toContainText('saved');
  
  // 5. Workspace write/read
  await page.goto('/workspace/cards');
  await page.fill('input[name="title"]', 'E2E Test Card');
  await page.click('button[type="submit"]');
  await expect(page.locator('.card-title')).toContainText('E2E Test Card');
  
  // 6. Skills gate
  const gateResponse = await page.request.post('http://127.0.0.1:8080/api/v1/skills/gate', {
    headers: { Origin: 'http://127.0.0.1:8080' },
    data: { scope_id: 'scope-a', id: 'skill-1', scope_id: 'scope-a', evidence: 'test', trajectory_closed: true, fell_back: false, verified_runs: 5, closed_trajectories: 3, child_card_ids: [], domain_general: true, contains_private_person_data: false, target_layer: 'L8' },
  });
  expect(gateResponse.status()).toBe(200);
  
  // 7. Logout
  await page.click('button[data-action="logout"]');
  await expect(page).toHaveURL('/login');
  
  // 8. No console errors
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  expect(errors).toHaveLength(0);
});