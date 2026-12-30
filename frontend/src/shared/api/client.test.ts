import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppModeSchema } from '../contracts/api.ts';
import {
  CosmosApiError,
  createCosmosClient,
  isTerminalPollStatus,
  normalizeApiV1Path,
  shouldClearLocalSession,
} from './client.ts';
import { resolveApiBaseUrl } from './path.ts';
import { computeBackoffMs, openEventStream, parseSseBlock, type SseEvent } from './sse.ts';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('normalizeApiV1Path prevents double prefixing and supports relative vs desktop bases', () => {
  assert.equal(resolveApiBaseUrl('web'), '/api/v1');
  assert.equal(
    resolveApiBaseUrl('desktop', 'http://127.0.0.1:8420/'),
    'http://127.0.0.1:8420',
  );
  assert.equal(
    normalizeApiV1Path('http://127.0.0.1:8420/api/v1', '/api/v1/auth/status'),
    'http://127.0.0.1:8420/api/v1/auth/status',
  );
  assert.equal(normalizeApiV1Path('/api/v1/', '/projects'), '/api/v1/projects');
  assert.equal(
    normalizeApiV1Path('http://127.0.0.1:8420', '/projects'),
    'http://127.0.0.1:8420/api/v1/projects',
  );
  assert.throws(() => normalizeApiV1Path('/api/v1', '/api/v1/api/v1/auth'));
  assert.throws(() => normalizeApiV1Path('http://127.0.0.1/api/v1/api/v1', '/x'));
});

test('CSRF, scope headers, Idempotency-Key, and envelope validation attach cleanly', async () => {
  let seenHeaders: Record<string, string> = {};
  let seenUrl = '';
  const client = createCosmosClient({
    getBaseUrl: () => '/api/v1',
    getScopeHeaders: () => ({ scopeId: 'scope-abc', worldEpoch: 7 }),
    getCsrfToken: () => 'csrf-xyz',
    onLocalSessionInvalidated: () => {
      throw new Error('must not invalidate');
    },
    fetchImpl: async (url, init) => {
      seenUrl = String(url);
      seenHeaders = (init?.headers ?? {}) as Record<string, string>;
      return jsonResponse({ ok: true, data: 'Advanced', error: null, request_id: 'req-1' });
    },
  });

  const mode = await client.post<string, { mode: string }>(
    '/mode',
    { mode: 'Advanced' },
    { idempotencyKey: 'idem-1', schema: AppModeSchema },
  );
  assert.equal(mode, 'Advanced');
  assert.equal(seenUrl, '/api/v1/mode');
  assert.equal(seenHeaders['X-Cosmos-CSRF'], 'csrf-xyz');
  assert.equal(seenHeaders['X-Cosmos-Scope-Id'], 'scope-abc');
  assert.equal(seenHeaders['X-Cosmos-Epoch'], '7');
  assert.equal(seenHeaders['Idempotency-Key'], 'idem-1');
});

test('safe 401 distinguishes SessionExpired/Invalid from SessionMissing and UpstreamProxyUnauthorized', async () => {
  const invalidated: string[] = [];
  const makeClient = (reason: string) =>
    createCosmosClient({
      getBaseUrl: () => '/api/v1',
      getScopeHeaders: () => ({ scopeId: 's', worldEpoch: 1 }),
      getCsrfToken: () => null,
      onLocalSessionInvalidated: (r) => invalidated.push(r),
      fetchImpl: async () =>
        jsonResponse(
          {
            ok: false,
            data: null,
            error: {
              code: 'Unauthorized',
              message: reason,
              remediation_action: 'reauth',
              retryable: false,
              http_status: 401,
              retry_after_ms: null,
            },
            request_id: 'req-401',
          },
          401,
          { 'X-Cosmos-Auth-Reason': reason },
        ),
    });

  assert.equal(shouldClearLocalSession('session_expired'), true);
  assert.equal(shouldClearLocalSession('session_invalid'), true);
  assert.equal(shouldClearLocalSession('session_missing'), false);
  assert.equal(shouldClearLocalSession('upstream_proxy_unauthorized'), false);

  for (const reason of [
    'upstream_proxy_unauthorized',
    'session_missing',
    'session_expired',
    'session_invalid',
  ]) {
    await assert.rejects(() => makeClient(reason).get('/me'), (err: unknown) => {
      assert.ok(err instanceof CosmosApiError);
      assert.equal(err.status, 401);
      assert.equal(err.authReason, reason);
      return true;
    });
  }
  assert.deepEqual(invalidated, ['session_expired', 'session_invalid']);
});

test('non-JSON 502 wraps into UpstreamUnavailable and stale worldEpoch resolves null', async () => {
  let epoch = 3;
  const client = createCosmosClient({
    getBaseUrl: () => '/api/v1',
    getScopeHeaders: () => ({ scopeId: 's', worldEpoch: epoch }),
    getCsrfToken: () => null,
    onLocalSessionInvalidated: () => {},
    fetchImpl: async (url) => {
      if (String(url).endsWith('/502')) {
        return new Response('<html>Bad Gateway</html>', {
          status: 502,
          headers: { 'Content-Type': 'text/html' },
        });
      }
      epoch = 4;
      const abortErr = new Error('aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    },
  });

  await assert.rejects(() => client.get('/502'), (err: unknown) => {
    assert.ok(err instanceof CosmosApiError);
    assert.equal(err.appError.code, 'UpstreamUnavailable');
    assert.equal(err.appError.retryable, true);
    return true;
  });

  const cancelled = await client.request('/slow');
  assert.equal(cancelled, null);
});

test('SSE parses blocks, stops on terminal 401/403/404, and replays Last-Event-ID', async () => {
  assert.equal(isTerminalPollStatus(401), true);
  assert.equal(isTerminalPollStatus(403), true);
  assert.equal(isTerminalPollStatus(404), true);
  assert.equal(isTerminalPollStatus(502), false);
  assert.equal(computeBackoffMs(0, 100, 1000), 100);
  assert.equal(computeBackoffMs(5, 100, 1000), 1000);

  assert.deepEqual(parseSseBlock('id: 42\nevent: delta\ndata: {"ok":true}'), {
    id: '42',
    event: 'delta',
    data: '{"ok":true}',
  });

  const errors: Array<{ status?: number; terminal: boolean }> = [];
  let calls = 0;
  const stop403 = openEventStream({
    url: '/api/v1/events',
    onEvent: () => {},
    onError: (e) => errors.push({ status: e.status, terminal: e.terminal }),
    fetchImpl: async () => {
      calls += 1;
      return new Response('forbidden', { status: 403 });
    },
  });
  await new Promise((r) => setTimeout(r, 20));
  stop403();
  assert.equal(calls, 1);
  assert.deepEqual(errors, [{ status: 403, terminal: true }]);

  const received: SseEvent[] = [];
  const encoder = new TextEncoder();
  const stopStream = openEventStream({
    url: '/api/v1/events',
    lastEventId: '9',
    baseDelayMs: 5000,
    onEvent: (ev) => received.push(ev),
    fetchImpl: async (_url, init) => {
      const h = (init?.headers ?? {}) as Record<string, string>;
      assert.equal(h['Last-Event-ID'], '9');
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('id: 10\nevent: ping\ndata: hi\n\n'));
            controller.close();
          },
        }),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      );
    },
  });
  await new Promise((r) => setTimeout(r, 25));
  stopStream();
  assert.deepEqual(received, [{ id: '10', event: 'ping', data: 'hi' }]);
});
