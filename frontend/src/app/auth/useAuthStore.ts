import {
  CosmosApiError,
  shouldClearLocalSession,
  type CosmosClient,
} from '../../shared/api/client.ts';
import type { AppError, UserRole } from '../../shared/contracts/api.ts';

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  display_name?: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  display_name?: string;
  invite_token?: string;
}

export interface AuthStatusPayload {
  initialized: boolean;
  authenticated: boolean;
  auth_required?: boolean;
  user: PublicUser | null;
  csrf_token?: string | null;
  registration_open?: boolean;
}

export interface AuthMePayload {
  user: PublicUser;
  csrf_token?: string | null;
}

export type AuthStatusKind = 'loading' | 'uninitialized' | 'unauthenticated' | 'authenticated';

export interface AuthSessionSnapshot {
  status: AuthStatusKind;
  user: PublicUser | null;
  csrfToken: string | null;
  registrationOpen: boolean;
  error: AppError | null;
  retryAfterSeconds: number | null;
  busy: boolean;
}

export function createInitialAuthSnapshot(): AuthSessionSnapshot {
  return {
    status: 'loading',
    user: null,
    csrfToken: null,
    registrationOpen: false,
    error: null,
    retryAfterSeconds: null,
    busy: false,
  };
}

export function retryAfterSecondsFromError(err: AppError): number | null {
  if (typeof err.retry_after_ms === 'number' && Number.isFinite(err.retry_after_ms) && err.retry_after_ms > 0) {
    return Math.ceil(err.retry_after_ms / 1000);
  }
  return null;
}

export function tickRetryAfter(seconds: number | null): number | null {
  if (seconds === null || seconds <= 1) return null;
  return seconds - 1;
}

export function validateOwnerRegistration(input: RegisterRequest, confirmPassword: string): string | null {
  if (input.username.trim().length < 2) return 'Username must be at least 2 characters.';
  if (!input.email.includes('@') || input.email.trim().length < 5) return 'Enter a valid email address.';
  if (input.password.length < 10) return 'Password must be at least 10 characters.';
  if (input.password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

export interface AuthController {
  getState(): AuthSessionSnapshot;
  subscribe(listener: (s: AuthSessionSnapshot) => void): () => void;
  refreshStatus(): Promise<void>;
  login(identifier: string, password: string): Promise<boolean>;
  register(input: RegisterRequest): Promise<boolean>;
  logout(allSessions?: boolean): Promise<void>;
  handleUnauthorizedHeader(reason: string | null): void;
  stepCountdown(): void;
}

/**
 * Single global authentication store controller wired to `/api/v1/auth/*` via `CosmosClient`.
 * Transient upstream 401s (`upstream_proxy_unauthorized`) never clear the local session.
 */
export function createAuthController(client: CosmosClient): AuthController {
  let state = createInitialAuthSnapshot();
  const listeners = new Set<(s: AuthSessionSnapshot) => void>();

  const emit = (patch: Partial<AuthSessionSnapshot>) => {
    state = { ...state, ...patch };
    for (const fn of listeners) fn(state);
  };

  const applyError = (err: unknown) => {
    if (err instanceof CosmosApiError) {
      emit({
        busy: false,
        error: err.appError,
        retryAfterSeconds: retryAfterSecondsFromError(err.appError),
      });
      return;
    }
    emit({
      busy: false,
      error: {
        code: 'InternalError',
        message: err instanceof Error ? err.message : 'Unexpected authentication error.',
        remediation_action: 'try_again',
        retryable: true,
        http_status: 500,
        retry_after_ms: null,
      },
      retryAfterSeconds: null,
    });
  };

  const hydrateMe = async (): Promise<AuthMePayload | null> => {
    try {
      const me = await client.get<AuthMePayload>('/auth/me', { skipScopeFencing: true });
      if (me && me.user) return me;
      return null;
    } catch {
      return null;
    }
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async refreshStatus() {
      emit({ error: null, busy: true });
      try {
        const res = await client.get<AuthStatusPayload>('/auth/status', { skipScopeFencing: true });
        const registrationOpen = Boolean(res.registration_open);
        if (res.auth_required === false && res.user) {
          emit({
            status: 'authenticated',
            user: res.user,
            csrfToken: res.csrf_token ?? null,
            registrationOpen: false,
            busy: false,
            error: null,
            retryAfterSeconds: null,
          });
          return;
        }
        if (!res.initialized) {
          emit({ status: 'uninitialized', user: null, csrfToken: null, registrationOpen, busy: false, error: null });
          return;
        }
        if (!res.authenticated || !res.user) {
          emit({ status: 'unauthenticated', user: null, csrfToken: null, registrationOpen, busy: false, error: null });
          return;
        }
        let user = res.user;
        let csrfToken = res.csrf_token ?? null;
        // Hydrate authoritative identity from /auth/me when available.
        const me = await hydrateMe();
        if (me?.user) {
          user = me.user;
          csrfToken = me.csrf_token ?? csrfToken;
        }
        emit({
          status: 'authenticated',
          user,
          csrfToken,
          registrationOpen,
          busy: false,
          error: null,
          retryAfterSeconds: null,
        });
      } catch (err) {
        applyError(err);
        if (state.status === 'loading') emit({ status: 'unauthenticated' });
      }
    },
    async login(identifier, password) {
      if (state.busy || (state.retryAfterSeconds !== null && state.retryAfterSeconds > 0)) return false;
      emit({ busy: true, error: null });
      try {
        const res = await client.post<AuthStatusPayload, { identifier: string; password: string }>(
          '/auth/login',
          { identifier: identifier.trim(), password },
          { skipScopeFencing: true },
        );
        emit({
          status: 'authenticated',
          user: res.user,
          csrfToken: res.csrf_token ?? null,
          registrationOpen: Boolean(res.registration_open),
          busy: false,
          error: null,
          retryAfterSeconds: null,
        });
        return true;
      } catch (err) {
        applyError(err);
        return false;
      }
    },
    async register(input) {
      if (state.busy) return false;
      emit({ busy: true, error: null });
      try {
        const res = await client.post<AuthStatusPayload, RegisterRequest>(
          '/auth/register',
          {
            username: input.username.trim(),
            email: input.email.trim(),
            password: input.password,
            ...(input.display_name?.trim() ? { display_name: input.display_name.trim() } : {}),
            ...(input.invite_token?.trim() ? { invite_token: input.invite_token.trim() } : {}),
          },
          { skipScopeFencing: true },
        );
        emit({
          status: 'authenticated',
          user: res.user,
          csrfToken: res.csrf_token ?? null,
          registrationOpen: Boolean(res.registration_open),
          busy: false,
          error: null,
          retryAfterSeconds: null,
        });
        return true;
      } catch (err) {
        applyError(err);
        return false;
      }
    },
    async logout(allSessions = false) {
      emit({ busy: true, error: null });
      try {
        await client.post('/auth/logout', { all_sessions: allSessions }, { skipScopeFencing: true });
      } finally {
        emit({
          status: 'unauthenticated',
          user: null,
          csrfToken: null,
          busy: false,
          retryAfterSeconds: null,
        });
      }
    },
    handleUnauthorizedHeader(reason) {
      if (!shouldClearLocalSession(reason)) return;
      emit({ status: 'unauthenticated', user: null, csrfToken: null });
    },
    stepCountdown() {
      const next = tickRetryAfter(state.retryAfterSeconds);
      if (next !== state.retryAfterSeconds) emit({ retryAfterSeconds: next });
    },
  };
}
