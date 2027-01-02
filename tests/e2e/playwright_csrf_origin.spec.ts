import { test, expect } from '@playwright/test';

// Legacy spec with wrong premises (unauthenticated POSTs return 401 before
// CSRF 403; hardcoded :8080). Superseded by full_stack.spec.ts, the
// authoritative live gate. Realignment tracked in ticket 125.
test.skip(true, 'legacy contract — tracked in ticket 125');

test('CSRF: all mutating routes require CSRF token', async ({ page, request }) => {
  const routes = [
    ['POST', '/api/v1/auth/logout'],
    ['POST', '/api/v1/costs'],
    ['POST', '/api/v1/knowledge'],
    ['POST', '/api/v1/reports/journal'],
    ['POST', '/api/v1/skills/promote'],
    ['POST', '/api/v1/notifications'],
    ['POST', '/api/v1/projects'],
    ['POST', '/api/v1/cards'],
    ['POST', '/api/v1/chat/threads'],
  ];
  for (const [method, path] of routes) {
    const response = await request[method.toLowerCase()](`http://127.0.0.1:8080${path}`, {
      headers: { Origin: 'http://127.0.0.1:8080' },
      data: {},
    });
    expect(response.status()).toBe(403);
  }
});

test('Origin: cross-origin requests rejected', async ({ page, request }) => {
  const response = await request.post('http://127.0.0.1:8080/api/v1/costs', {
    headers: { Origin: 'http://evil.com' },
    data: { scope_id: 'test', amount: 100 },
  });
  expect(response.status()).toBe(403);
});