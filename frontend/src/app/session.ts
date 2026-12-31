import { createCosmosClient, type CosmosClient } from '../shared/api/client.ts';
import { createAuthController, type AuthController } from './auth/useAuthStore.ts';

export interface SessionRuntime {
  client: CosmosClient;
  auth: AuthController;
}

export function createSessionRuntime(baseUrl = ''): SessionRuntime {
  let csrfToken: string | null = null;
  let scopeId = '/L8/default';
  let worldEpoch = 0;

  const client = createCosmosClient({
    getBaseUrl: () => baseUrl,
    getScopeHeaders: () => ({ scopeId, worldEpoch }),
    getCsrfToken: () => csrfToken,
    onLocalSessionInvalidated: () => {
      csrfToken = null;
    },
  });

  // Wrap auth controller to capture csrf token updates.
  const inner = createAuthController(client);
  const auth: AuthController = {
    getState: inner.getState,
    subscribe: inner.subscribe,
    refreshStatus: async () => {
      await inner.refreshStatus();
      csrfToken = inner.getState().csrfToken;
    },
    login: async (identifier, password) => {
      const ok = await inner.login(identifier, password);
      csrfToken = inner.getState().csrfToken;
      return ok;
    },
    register: async (input) => {
      const ok = await inner.register(input);
      csrfToken = inner.getState().csrfToken;
      return ok;
    },
    logout: async (allSessions) => {
      await inner.logout(allSessions);
      csrfToken = null;
    },
    handleUnauthorizedHeader: inner.handleUnauthorizedHeader,
    stepCountdown: inner.stepCountdown,
  };

  return { client, auth };
}
