import { test, expect } from '@playwright/test';

// Legacy spec (hardcoded :8080, wrong status premise for unauthenticated
// calls). SSRF blocking is covered by blood tests + e2e_flows. Superseded by
// full_stack.spec.ts, the authoritative live gate. Ticket 125.
test.skip(true, 'legacy contract — tracked in ticket 125');

test('scraper: SSRF attacks blocked', async ({ page, request }) => {
  const maliciousUrls = [
    'http://127.0.0.1:22/',
    'http://169.254.169.254/',
    'http://10.0.0.1/',
    'http://172.16.0.1/',
    'http://192.168.1.1/',
    'http://localhost/',
  ];
  for (const url of maliciousUrls) {
    const response = await request.post('http://127.0.0.1:8080/api/v1/scraper/validate', {
      headers: { Origin: 'http://127.0.0.1:8080' },
      data: { url },
    });
    expect(response.status()).toBe(403);
  }
});