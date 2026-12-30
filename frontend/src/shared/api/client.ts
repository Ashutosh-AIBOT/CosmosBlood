import {
  AppErrorSchema,
  createApiEnvelopeSchema,
  type AppError,
  type ContractValidator,
} from '../contracts/api.ts';
import { isTerminalPollStatus, normalizeApiV1Path } from './path.ts';
import { openEventStream, type EventStreamOptions } from './sse.ts';

export { isTerminalPollStatus, normalizeApiV1Path };

export type AuthFailureReasonHeader =
  | 'session_missing'
  | 'session_expired'
  | 'session_invalid'
  | 'upstream_proxy_unauthorized';

export function shouldClearLocalSession(reason: string | null): boolean {
  return reason === 'session_expired' || reason === 'session_invalid';
}

export interface ApiRequestOptions<TBody = unknown> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: TBody;
  idempotencyKey?: string;
  signal?: AbortSignal;
  skipScopeFencing?: boolean;
  schema?: ContractValidator<unknown>;
}

export class CosmosApiError extends Error {
  readonly status: number;
  readonly appError: AppError;
  readonly authReason: string | null;
  readonly cancelled: boolean;

  constructor(status: number, appError: AppError, authReason: string | null = null, cancelled = false) {
    super(appError.message);
    this.name = 'CosmosApiError';
    this.status = status;
    this.appError = appError;
    this.authReason = authReason;
    this.cancelled = cancelled;
  }
}

export interface ScopeHeaders {
  scopeId: string;
  worldEpoch: number;
}

export interface CosmosClientDeps {
  getBaseUrl: () => string;
  getScopeHeaders: () => ScopeHeaders;
  getCsrfToken: () => string | null;
  onLocalSessionInvalidated: (reason: AuthFailureReasonHeader) => void;
  fetchImpl?: typeof fetch;
  getEpochSignal?: (worldEpoch: number) => AbortSignal | undefined;
}

export interface CosmosClient {
  request<T, B = unknown>(path: string, opts?: ApiRequestOptions<B>): Promise<T | null>;
  get<T>(path: string, opts?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  post<T, B = unknown>(path: string, body?: B, opts?: Omit<ApiRequestOptions<B>, 'method' | 'body'>): Promise<T>;
  put<T, B = unknown>(path: string, body?: B, opts?: Omit<ApiRequestOptions<B>, 'method' | 'body'>): Promise<T>;
  patch<T, B = unknown>(path: string, body?: B, opts?: Omit<ApiRequestOptions<B>, 'method' | 'body'>): Promise<T>;
  del<T>(path: string, opts?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T>;
  openEventStream(path: string, opts: Omit<EventStreamOptions, 'url' | 'headers' | 'getWorldEpoch'>): () => void;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function upstreamError(status: number, message: string): AppError {
  return {
    code: status >= 500 ? 'UpstreamUnavailable' : status === 401 ? 'Unauthorized' : 'InternalError',
    message,
    remediation_action: status >= 500 ? 'retry_after_backoff' : 'check_request',
    retryable: status >= 500 || status === 429,
    http_status: status >= 100 && status <= 599 ? status : 502,
    retry_after_ms: null,
  };
}

function isAbortError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { name?: string }).name === 'AbortError';
}

function combineSignals(a?: AbortSignal, b?: AbortSignal): AbortSignal | undefined {
  if (!a) return b;
  if (!b) return a;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([a, b]);
  return a;
}

export function createCosmosClient(deps: CosmosClientDeps): CosmosClient {
  const fetchFn = deps.fetchImpl ?? globalThis.fetch;

  function buildHeaders(
    method: string,
    idempotencyKey?: string,
    hasJsonBody?: boolean,
  ): { headers: Record<string, string>; epoch: number } {
    const scope = deps.getScopeHeaders();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Cosmos-Scope-Id': scope.scopeId,
      'X-Cosmos-Epoch': String(scope.worldEpoch),
    };
    if (hasJsonBody) headers['Content-Type'] = 'application/json';
    if (MUTATION_METHODS.has(method)) {
      const csrf = deps.getCsrfToken();
      if (csrf) headers['X-Cosmos-CSRF'] = csrf;
    }
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    return { headers, epoch: scope.worldEpoch };
  }

  async function request<T, B = unknown>(path: string, opts: ApiRequestOptions<B> = {}): Promise<T | null> {
    const method = opts.method ?? 'GET';
    const url = normalizeApiV1Path(deps.getBaseUrl(), path);
    const hasBody = opts.body !== undefined && method !== 'GET';
    const { headers, epoch } = buildHeaders(method, opts.idempotencyKey, hasBody);
    const epochSignal = opts.skipScopeFencing ? undefined : deps.getEpochSignal?.(epoch);
    const signal = combineSignals(opts.signal, epochSignal);

    let res: Response;
    try {
      res = await fetchFn(url, {
        method,
        headers,
        body: hasBody ? JSON.stringify(opts.body) : undefined,
        credentials: 'same-origin',
        signal,
      });
    } catch (err) {
      if (isAbortError(err) && !opts.skipScopeFencing && deps.getScopeHeaders().worldEpoch !== epoch) {
        return null;
      }
      if (isAbortError(err)) {
        throw new CosmosApiError(0, upstreamError(504, 'request_aborted'), null, true);
      }
      throw new CosmosApiError(
        502,
        upstreamError(502, err instanceof Error ? err.message : 'network_error'),
      );
    }

    if (!opts.skipScopeFencing && deps.getScopeHeaders().worldEpoch !== epoch) {
      return null;
    }

    const authReason = res.headers.get('X-Cosmos-Auth-Reason');
    if (res.status === 401 && shouldClearLocalSession(authReason)) {
      deps.onLocalSessionInvalidated(authReason as AuthFailureReasonHeader);
    }

    const contentType = res.headers.get('Content-Type') ?? '';
    let payload: unknown = null;
    if (contentType.includes('application/json')) {
      try {
        payload = await res.json();
      } catch {
        throw new CosmosApiError(
          res.status || 502,
          upstreamError(res.status || 502, 'invalid_json_response'),
          authReason,
        );
      }
    } else if (!res.ok) {
      throw new CosmosApiError(
        res.status,
        upstreamError(res.status, `non_json_error_${res.status}`),
        authReason,
      );
    }

    if (opts.schema && payload !== null) {
      const envSchema = createApiEnvelopeSchema(opts.schema);
      const parsed = envSchema.safeParse(payload);
      if (!parsed.success) {
        throw new CosmosApiError(res.status, upstreamError(res.status, parsed.error), authReason);
      }
      if (!res.ok || !parsed.data.ok) {
        throw new CosmosApiError(
          res.status,
          parsed.data.error ?? upstreamError(res.status, 'request_failed'),
          authReason,
        );
      }
      return parsed.data.data as T;
    }

    if (!res.ok) {
      const rawErr =
        payload && typeof payload === 'object' && 'error' in payload
          ? AppErrorSchema.safeParse((payload as { error: unknown }).error)
          : null;
      throw new CosmosApiError(
        res.status,
        rawErr && rawErr.success ? rawErr.data : upstreamError(res.status, `http_${res.status}`),
        authReason,
      );
    }

    if (payload && typeof payload === 'object' && 'ok' in payload && 'data' in payload) {
      const env = payload as { ok: boolean; data: T; error?: unknown };
      if (!env.ok) {
        const parsedErr = AppErrorSchema.safeParse(env.error);
        throw new CosmosApiError(
          res.status,
          parsedErr.success ? parsedErr.data : upstreamError(res.status, 'request_failed'),
          authReason,
        );
      }
      return env.data;
    }
    return payload as T;
  }

  return {
    request,
    get: <T>(p: string, o?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
      request<T>(p, { ...o, method: 'GET' }) as Promise<T>,
    post: <T, B = unknown>(p: string, b?: B, o?: Omit<ApiRequestOptions<B>, 'method' | 'body'>) =>
      request<T, B>(p, { ...o, method: 'POST', body: b }) as Promise<T>,
    put: <T, B = unknown>(p: string, b?: B, o?: Omit<ApiRequestOptions<B>, 'method' | 'body'>) =>
      request<T, B>(p, { ...o, method: 'PUT', body: b }) as Promise<T>,
    patch: <T, B = unknown>(p: string, b?: B, o?: Omit<ApiRequestOptions<B>, 'method' | 'body'>) =>
      request<T, B>(p, { ...o, method: 'PATCH', body: b }) as Promise<T>,
    del: <T>(p: string, o?: Omit<ApiRequestOptions, 'method' | 'body'>) =>
      request<T>(p, { ...o, method: 'DELETE' }) as Promise<T>,
    openEventStream(path, opts) {
      const scope = deps.getScopeHeaders();
      const url = normalizeApiV1Path(deps.getBaseUrl(), path);
      return openEventStream({
        ...opts,
        url,
        headers: {
          Accept: 'text/event-stream',
          'X-Cosmos-Scope-Id': scope.scopeId,
          'X-Cosmos-Epoch': String(scope.worldEpoch),
        },
        getWorldEpoch: () => deps.getScopeHeaders().worldEpoch,
        initialWorldEpoch: scope.worldEpoch,
      });
    },
  };
}
