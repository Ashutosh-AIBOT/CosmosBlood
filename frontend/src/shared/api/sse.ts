import { isTerminalPollStatus } from './path.ts';

export interface SseEvent {
  id: string | null;
  event: string;
  data: string;
}

export interface EventStreamOptions {
  url: string;
  headers?: Record<string, string>;
  onEvent: (event: SseEvent) => void;
  onError?: (error: { status?: number; message: string; terminal: boolean }) => void;
  signal?: AbortSignal;
  getWorldEpoch?: () => number;
  initialWorldEpoch?: number;
  fetchImpl?: typeof fetch;
  baseDelayMs?: number;
  maxDelayMs?: number;
  lastEventId?: string | null;
}

export function parseSseBlock(block: string): SseEvent | null {
  const lines = block.replace(/\r\n/g, '\n').split('\n');
  let id: string | null = null;
  let event = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'id') id = value;
    else if (field === 'event') event = value;
    else if (field === 'data') dataLines.push(value);
  }

  if (dataLines.length === 0) return null;
  return { id, event, data: dataLines.join('\n') };
}

export function computeBackoffMs(attempt: number, baseMs = 250, maxMs = 15_000): number {
  const exp = Math.min(attempt, 10);
  return Math.min(maxMs, baseMs * 2 ** exp);
}

export function openEventStream(opts: EventStreamOptions): () => void {
  const fetchFn = opts.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const baseMs = opts.baseDelayMs ?? 250;
  const maxMs = opts.maxDelayMs ?? 15_000;
  let closed = false;
  let lastId: string | null = opts.lastEventId ?? null;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const isStaleEpoch = () =>
    opts.initialWorldEpoch !== undefined &&
    opts.getWorldEpoch !== undefined &&
    opts.getWorldEpoch() !== opts.initialWorldEpoch;

  const stop = () => {
    closed = true;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    controller.abort();
  };

  if (opts.signal) {
    if (opts.signal.aborted) {
      stop();
      return stop;
    }
    opts.signal.addEventListener('abort', stop, { once: true });
  }

  const scheduleReconnect = () => {
    if (closed || isStaleEpoch()) return;
    const delay = computeBackoffMs(attempt, baseMs, maxMs);
    attempt += 1;
    timer = setTimeout(() => {
      timer = null;
      void connect();
    }, delay);
  };

  const connect = async (): Promise<void> => {
    if (closed || isStaleEpoch()) return;
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (lastId) headers['Last-Event-ID'] = lastId;

    let res: Response;
    try {
      res = await fetchFn(opts.url, { method: 'GET', headers, signal: controller.signal });
    } catch (err) {
      if (closed || isStaleEpoch()) return;
      opts.onError?.({
        message: err instanceof Error ? err.message : 'sse_network_error',
        terminal: false,
      });
      scheduleReconnect();
      return;
    }

    if (isTerminalPollStatus(res.status)) {
      opts.onError?.({ status: res.status, message: `sse_terminal_${res.status}`, terminal: true });
      stop();
      return;
    }

    if (!res.ok || !res.body) {
      opts.onError?.({ status: res.status, message: `sse_http_${res.status}`, terminal: false });
      scheduleReconnect();
      return;
    }

    attempt = 0;
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (!closed && !isStaleEpoch()) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, '\n');
        let sep = buffer.indexOf('\n\n');
        while (sep !== -1) {
          const block = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          const ev = parseSseBlock(block);
          if (ev && !isStaleEpoch()) {
            if (ev.id !== null) lastId = ev.id;
            opts.onEvent(ev);
          }
          sep = buffer.indexOf('\n\n');
        }
      }
    } catch (err) {
      if (closed || isStaleEpoch()) return;
      opts.onError?.({
        message: err instanceof Error ? err.message : 'sse_read_error',
        terminal: false,
      });
    } finally {
      reader.releaseLock();
    }

    scheduleReconnect();
  };

  void connect();
  return stop;
}
