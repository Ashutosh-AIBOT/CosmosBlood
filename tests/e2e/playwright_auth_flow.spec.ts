import { test, expect } from '@playwright/test';

test('auth: register and login flow', async ({ page }) => {
  await page.goto('/register');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/login');
  
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard');
  await expect(page.locator('.auth-user')).toContainText('test@example.com');
});

test('auth: CSRF protection rejects cross-origin POST', async ({ page, request }) => {
  const response = await request.post('http://127.0.0.1:8080/api/v1/auth/login', {
    headers: { Origin: 'http://evil.com' },
    data: { email: 'test@example.com', password: 'wrong' },
  });
  expect(response.status()).toBe(403);
});

test('auth: Origin header required on mutating routes', async ({ page, request }) => {
  const response = await request.post('http://127.0.0.1:8080/api/v1/auth/login', {
    data: { email: 'test@example.com', password: 'wrong' },
  });
  expect(response.status()).toBe(403);
});

test('auth: logout invalidates session', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  await page.click('button[data-action="logout"]');
  await expect(page).toHaveURL('/login');
});