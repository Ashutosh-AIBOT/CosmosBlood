import { test, expect } from '@playwright/test';

// Legacy spec (hardcoded :8080, retired /login UI, malformed payload with a
// duplicate scope_id key). The 5-gate is covered by blood tests. Superseded
// by full_stack.spec.ts, the authoritative live gate. Ticket 125.
test.skip(true, 'legacy contract — tracked in ticket 125');

test('skills: 5-gate returns 422 on scope mismatch', async ({ page, request }) => {
  await page.goto('/login');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'securepass123');
  await page.click('button[type="submit"]');
  
  const response = await request.post('http://127.0.0.1:8080/api/v1/skills/gate', {
    headers: { Origin: 'http://127.0.0.1:8080' },
    data: { scope_id: 'scope-a', id: 'skill-1', evidence: 'test' },
  });
  expect(response.status()).toBe(422);
});

test('skills: 5-gate returns 200 on valid promotion', async ({ page, request }) => {
  const response = await request.post('http://127.0.0.1:8080/api/v1/skills/gate', {
    headers: { Origin: 'http://127.0.0.1:8080' },
    data: { scope_id: 'scope-a', id: 'skill-1', scope_id: 'scope-a', evidence: 'test', trajectory_closed: true, fell_back: false, verified_runs: 5, closed_trajectories: 3, child_card_ids: [], domain_general: true, contains_private_person_data: false, target_layer: 'L8' },
  });
  expect(response.status()).toBe(200);
});