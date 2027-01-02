import { type Page } from '@playwright/test';

export interface SseResult {
  ok: boolean;
  event?: string;
  data?: string;
  error?: string;
}

/**
 * Opens an EventSource to the SSE events endpoint and resolves once the
 * connection opens or the first message arrives. Closes the source on resolve.
 * Falls back to failing on timeout (5s) or transport error.
 */
export async function assertSseConnected(page: Page, url: string, timeoutMs = 5000): Promise<SseResult> {
  return page.evaluate(async ({ url, timeoutMs }) => {
    return new Promise<SseResult>((resolve) => {
      let resolved = false;
      const finish = (result: SseResult) => {
        if (resolved) return;
        resolved = true;
        try { es.close(); } catch { /* noop */ }
        clearTimeout(timer);
        resolve(result);
      };
      const es = new EventSource(url);
      const timer = setTimeout(() => finish({ ok: false, error: 'timeout' }), timeoutMs);
      es.onopen = () => finish({ ok: true, event: 'open' });
      es.onmessage = (e) => finish({ ok: true, event: 'message', data: e.data });
      es.onerror = () => {
        if (!resolved) finish({ ok: false, error: 'error' });
      };
    });
  }, { url, timeoutMs });
}
