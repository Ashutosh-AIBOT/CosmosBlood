import test from 'node:test';
import assert from 'node:assert/strict';
import { safeRelativeAppPath } from './safeNextPath.ts';
import {
  createAuthController,
  retryAfterSecondsFromError,
  tickRetryAfter,
  validateOwnerRegistration,
} from './useAuthStore.ts';
import { CosmosApiError, type CosmosClient } from '../../shared/api/client.ts';

function fakeClient(overrides: Partial<CosmosClient>): CosmosClient {
  const unimpl = async () => { throw new Error('unexpected call'); };
  return {
    request: unimpl as CosmosClient['request'],
    get: unimpl as CosmosClient['get'],
    post: unimpl as CosmosClient['post'],
    put: unimpl as CosmosClient['put'],
    patch: unimpl as CosmosClient['patch'],
    del: unimpl as CosmosClient['del'],
    openEventStream: () => () => {},
    ...overrides,
  };
}

test('safeRelativeAppPath blocks open redirects and allows app paths', () => {
  assert.equal(safeRelativeAppPath('/workspace/c1'), '/workspace/c1');
  assert.equal(safeRelativeAppPath('https://evil.example'), '/');
  assert.equal(safeRelativeAppPath('//evil.example/path'), '/');
  assert.equal(safeRelativeAppPath('/\\evil.example'), '/');
  assert.equal(safeRelativeAppPath('javascript:alert(1)'), '/');
  assert.equal(safeRelativeAppPath(null), '/');
  assert.equal(safeRelativeAppPath('  /settings/appearance  '), '/settings/appearance');
});

test('refreshStatus distinguishes uninitialized vs unauthenticated vs authenticated', async () => {
  const c1 = createAuthController(fakeClient({
    get: (async () => ({ initialized: false, authenticated: false, user: null })) as CosmosClient['get'],
  }));
  await c1.refreshStatus();
  assert.equal(c1.getState().status, 'uninitialized');

  const c2 = createAuthController(fakeClient({
    get: (async () => ({
      initialized: true,
      authenticated: true,
      user: { id: 'u1', username: 'owner', email: 'o@example.test', role: 'Owner' },
      csrf_token: 'csrf-1',
    })) as CosmosClient['get'],
  }));
  await c2.refreshStatus();
  assert.equal(c2.getState().status, 'authenticated');
  assert.equal(c2.getState().csrfToken, 'csrf-1');
});

test('login rate-limit 429 sets retry countdown and blocks retry during lockout', async () => {
  let calls = 0;
  const ctrl = createAuthController(fakeClient({
    post: (async () => {
      calls += 1;
      throw new CosmosApiError(429, {
        code: 'RateLimited',
        message: 'Too many attempts',
        remediation_action: 'wait_before_retry',
        retryable: true,
        http_status: 429,
        retry_after_ms: 30000,
      });
    }) as CosmosClient['post'],
  }));

  const ok = await ctrl.login('owner', 'wrong-pass');
  assert.equal(ok, false);
  assert.equal(ctrl.getState().retryAfterSeconds, 30);
  assert.equal(calls, 1);

  const blocked = await ctrl.login('owner', 'wrong-pass');
  assert.equal(blocked, false);
  assert.equal(calls, 1);

  ctrl.stepCountdown();
  assert.equal(ctrl.getState().retryAfterSeconds, 29);
  assert.equal(tickRetryAfter(1), null);
  assert.equal(retryAfterSecondsFromError({
    code: 'RateLimited', message: '', remediation_action: '', retryable: true, http_status: 429, retry_after_ms: 1500,
  }), 2);
});

test('transient upstream 401 does not clear authenticated local session', async () => {
  const ctrl = createAuthController(fakeClient({
    get: (async () => ({
      initialized: true,
      authenticated: true,
      user: { id: 'u1', username: 'owner', email: 'o@example.test', role: 'Owner' },
    })) as CosmosClient['get'],
  }));
  await ctrl.refreshStatus();
  ctrl.handleUnauthorizedHeader('upstream_proxy_unauthorized');
  assert.equal(ctrl.getState().status, 'authenticated');
  ctrl.handleUnauthorizedHeader('session_expired');
  assert.equal(ctrl.getState().status, 'unauthenticated');
});

test('validateOwnerRegistration enforces password policy and match', () => {
  assert.ok(validateOwnerRegistration({ username: 'a', email: 'a@b.co', password: 'longpassword12' }, 'longpassword12'));
  assert.ok(validateOwnerRegistration({ username: 'owner', email: 'bad', password: 'longpassword12' }, 'longpassword12'));
  assert.ok(validateOwnerRegistration({ username: 'owner', email: 'o@b.co', password: 'short' }, 'short'));
  assert.ok(validateOwnerRegistration({ username: 'owner', email: 'o@b.co', password: 'longpassword12' }, 'mismatch1234'));
  assert.equal(validateOwnerRegistration({ username: 'owner', email: 'o@b.co', password: 'longpassword12' }, 'longpassword12'), null);
});
