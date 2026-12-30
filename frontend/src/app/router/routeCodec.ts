import { SETTINGS_SECTION_IDS, type AppMode, type SettingsSectionId } from '../../shared/contracts/api.ts';

export type RuntimeHostKind = 'desktop' | 'web';

export interface CosmosRoute {
  mode: AppMode;
  settingsSection?: SettingsSectionId;
  projectId?: string;
  threadId?: string;
  cardId?: string;
}

export interface HostEnvLike {
  protocol?: string;
  hostname?: string;
  userAgent?: string;
  isDesktopFlag?: boolean;
  hasTauriIpc?: boolean;
}

const DEFAULT_PATH = '/advanced';
const DEFAULT_SETTINGS_SECTION: SettingsSectionId = 'Profile';

const SECTION_TO_SLUG: Record<SettingsSectionId, string> = {
  Profile: 'profile', Services: 'services', AiAccounts: 'ai-accounts', Browser: 'browser',
  McpServers: 'mcp-servers', PluginsSkills: 'plugins-skills', Secrets: 'secrets',
  UsersAccess: 'users-access', ConnectedServers: 'connected-servers', RemoteControl: 'remote-control',
  Costs: 'costs', Notifications: 'notifications', Chat: 'chat', Voice: 'voice',
  Appearance: 'appearance', About: 'about', SystemMaintenance: 'system-maintenance',
};

const SLUG_TO_SECTION = new Map<string, SettingsSectionId>(
  SETTINGS_SECTION_IDS.map((id) => [SECTION_TO_SLUG[id], id]),
);

export function detectRuntimeHost(env?: HostEnvLike): RuntimeHostKind {
  const g = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : undefined;
  const protocol = env?.protocol ?? (typeof window !== 'undefined' ? window.location?.protocol : '');
  const hostname = env?.hostname ?? (typeof window !== 'undefined' ? window.location?.hostname : '');
  const userAgent = env?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const isDesktopFlag = env?.isDesktopFlag ?? g?.__COSMOS_DESKTOP__ === true;
  const hasTauriIpc = env?.hasTauriIpc ?? Boolean(g?.__TAURI__ || g?.__TAURI_INTERNALS__);

  if (isDesktopFlag || hasTauriIpc) return 'desktop';
  if (protocol === 'tauri:' || protocol === 'file:') return 'desktop';
  if (hostname === 'tauri.localhost') return 'desktop';
  if (/\bTauri\b/i.test(userAgent)) return 'desktop';
  return 'web';
}

export function safeRelativeAppPath(raw: string): string {
  if (typeof raw !== 'string') return DEFAULT_PATH;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return DEFAULT_PATH;
  if (trimmed.includes('\\') || /[\u0000-\u001f]/.test(trimmed)) return DEFAULT_PATH;
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(trimmed)) return DEFAULT_PATH;
  return trimmed;
}

export function parseCosmosRoute(pathname: string): CosmosRoute {
  const safe = safeRelativeAppPath(pathname).split('?')[0].split('#')[0];
  const parts = safe.split('/').filter(Boolean);
  if (parts.length === 0 || parts[0] === 'advanced') {
    if (parts[1] === 'cards' && parts[2]) {
      return { mode: 'Advanced', cardId: decodeURIComponent(parts[2]) };
    }
    return { mode: 'Advanced' };
  }
  if (parts[0] === 'profile') return { mode: 'Profile' };
  if (parts[0] === 'ai') {
    const route: CosmosRoute = { mode: 'Ai' };
    if (parts[1] === 'projects' && parts[2]) {
      route.projectId = decodeURIComponent(parts[2]);
      if (parts[3] === 'threads' && parts[4]) {
        route.threadId = decodeURIComponent(parts[4]);
      }
    }
    return route;
  }
  if (parts[0] === 'settings') {
    const section = parts[1] ? SLUG_TO_SECTION.get(parts[1].toLowerCase()) : undefined;
    return { mode: 'Settings', settingsSection: section ?? DEFAULT_SETTINGS_SECTION };
  }
  return { mode: 'Advanced' };
}

export function formatCosmosRoute(route: CosmosRoute): string {
  if (route.mode === 'Profile') return '/profile';
  if (route.mode === 'Settings') {
    const section = route.settingsSection ?? DEFAULT_SETTINGS_SECTION;
    return `/settings/${SECTION_TO_SLUG[section]}`;
  }
  if (route.mode === 'Ai') {
    if (route.projectId) {
      const base = `/ai/projects/${encodeURIComponent(route.projectId)}`;
      return route.threadId ? `${base}/threads/${encodeURIComponent(route.threadId)}` : base;
    }
    return '/ai';
  }
  return route.cardId ? `/advanced/cards/${encodeURIComponent(route.cardId)}` : DEFAULT_PATH;
}

export interface MemoryHistoryController {
  getCurrentPath(): string;
  canGoBack(): boolean;
  navigate(path: string, opts?: { replace?: boolean }): string;
  goBack(): string;
  reset(path?: string): string;
}

export function createMemoryHistoryController(initialPath = DEFAULT_PATH): MemoryHistoryController {
  let stack = [safeRelativeAppPath(initialPath)];
  return {
    getCurrentPath: () => stack[stack.length - 1],
    canGoBack: () => stack.length > 1,
    navigate(path: string, opts?: { replace?: boolean }) {
      const next = safeRelativeAppPath(path);
      if (opts?.replace) stack[stack.length - 1] = next;
      else if (stack[stack.length - 1] !== next) stack.push(next);
      return stack[stack.length - 1];
    },
    goBack() {
      if (stack.length > 1) stack.pop();
      return stack[stack.length - 1];
    },
    reset(path = DEFAULT_PATH) {
      stack = [safeRelativeAppPath(path)];
      return stack[0];
    },
  };
}

export type ShortcutAction = 'quick-switcher' | 'open-settings' | 'escape';

const VALID_SHORTCUTS = new Set<ShortcutAction>(['quick-switcher', 'open-settings', 'escape']);

export function parseShortcutMessage(
  event: { origin: string; data: unknown },
  allowedOrigins: readonly string[],
): ShortcutAction | null {
  if (!allowedOrigins.includes(event.origin) || !event.data || typeof event.data !== 'object') {
    return null;
  }
  const payload = event.data as Record<string, unknown>;
  if (payload.type !== 'cosmos:shortcut') return null;
  if (typeof payload.action !== 'string' || !VALID_SHORTCUTS.has(payload.action as ShortcutAction)) {
    return null;
  }
  return payload.action as ShortcutAction;
}
