import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME_CSP,
  handleBridgeKeyRequest,
  isPowerAllowedForLevel,
  isSandboxKeyAllowed,
  SANDBOX_ATTR,
  SANDBOX_MAX_BODY_BYTES,
  validateArtifactPayload,
} from './sandboxBridge.ts';

test('sandbox enforces allow-scripts without allow-same-origin and strict CSP', () => {
  assert.equal(SANDBOX_ATTR, 'allow-scripts');
  assert.equal(SANDBOX_ATTR.includes('allow-same-origin'), false);
  assert.ok(FRAME_CSP.includes("default-src 'none'"));
});

test('bridge enforces key allowlist, source check, artifact limits, and L12 browser policy', () => {
  assert.equal(isSandboxKeyAllowed('cardTitle'), true);
  assert.equal(isSandboxKeyAllowed('authToken'), false);

  assert.deepEqual(
    handleBridgeKeyRequest('authToken', { authToken: 'secret' }, true),
    { ok: false, error: 'key_not_allowed' },
  );
  assert.deepEqual(
    handleBridgeKeyRequest('cardTitle', { cardTitle: 'Lab' }, false),
    { ok: false, error: 'untrusted_source' },
  );
  assert.deepEqual(
    handleBridgeKeyRequest('cardTitle', { cardTitle: 'Lab' }, true),
    { ok: true, value: 'Lab' },
  );

  assert.deepEqual(validateArtifactPayload(100, 'ok'), { ok: false, status: 400, error: 'workspace_item_limit_exceeded' });
  assert.deepEqual(validateArtifactPayload(1, 'x'.repeat(SANDBOX_MAX_BODY_BYTES + 1)), { ok: false, status: 413, error: 'payload_too_large' });
  assert.deepEqual(validateArtifactPayload(1, 'ok'), { ok: true });

  assert.equal(isPowerAllowedForLevel('L12', 'browser'), false);
  assert.equal(isPowerAllowedForLevel('L9', 'browser'), true);
});
