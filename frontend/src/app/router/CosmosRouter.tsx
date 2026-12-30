import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createMemoryHistoryController,
  detectRuntimeHost,
  formatCosmosRoute,
  parseCosmosRoute,
  parseShortcutMessage,
  safeRelativeAppPath,
  type CosmosRoute,
  type RuntimeHostKind,
  type ShortcutAction,
} from './routeCodec.ts';

export { detectRuntimeHost, formatCosmosRoute, parseCosmosRoute };
export type { CosmosRoute, RuntimeHostKind, ShortcutAction };

export interface CosmosNavigationContextValue {
  hostKind: RuntimeHostKind;
  current: CosmosRoute;
  navigate: (route: CosmosRoute, opts?: { replace?: boolean }) => void;
  goBack: () => void;
  canGoBack: boolean;
}

const CosmosNavigationContext = createContext<CosmosNavigationContextValue | null>(null);

export interface CosmosRouterProps {
  children: ReactNode;
  initialPath?: string;
  worldEpoch?: number;
  hostKindOverride?: RuntimeHostKind;
  allowedShortcutOrigins?: readonly string[];
  onShortcut?: (action: ShortcutAction) => void;
}

export function CosmosRouter({
  children,
  initialPath = '/advanced',
  worldEpoch = 0,
  hostKindOverride,
  allowedShortcutOrigins,
  onShortcut,
}: CosmosRouterProps) {
  const hostKind = useMemo(
    () => hostKindOverride ?? detectRuntimeHost(),
    [hostKindOverride],
  );
  const memoryRef = useRef(
    createMemoryHistoryController(
      hostKind === 'web' && typeof window !== 'undefined'
        ? window.location.pathname
        : initialPath,
    ),
  );
  const [pathname, setPathname] = useState(() => memoryRef.current.getCurrentPath());
  const [canGoBack, setCanGoBack] = useState(() => memoryRef.current.canGoBack());
  const prevEpochRef = useRef(worldEpoch);

  // Reset in-memory stack cleanly on worldEpoch scope switch so Back never revisits purged IDs.
  useEffect(() => {
    if (prevEpochRef.current === worldEpoch) return;
    prevEpochRef.current = worldEpoch;
    if (hostKind === 'desktop') {
      const next = memoryRef.current.reset('/advanced');
      setPathname(next);
      setCanGoBack(false);
    } else if (typeof window !== 'undefined') {
      const next = safeRelativeAppPath('/advanced');
      window.history.replaceState(null, '', next);
      setPathname(next);
      setCanGoBack(window.history.length > 1);
    }
  }, [hostKind, worldEpoch]);

  // Web mode only: sync browser back/forward via popstate.
  useEffect(() => {
    if (hostKind !== 'web' || typeof window === 'undefined') return;
    const onPopState = () => {
      setPathname(safeRelativeAppPath(window.location.pathname));
      setCanGoBack(window.history.length > 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [hostKind]);

  const navigate = useCallback(
    (route: CosmosRoute, opts?: { replace?: boolean }) => {
      const target = formatCosmosRoute(route);
      if (hostKind === 'desktop') {
        const next = memoryRef.current.navigate(target, opts);
        setPathname(next);
        setCanGoBack(memoryRef.current.canGoBack());
        return;
      }
      if (typeof window !== 'undefined') {
        if (opts?.replace) window.history.replaceState(null, '', target);
        else window.history.pushState(null, '', target);
        setPathname(target);
        setCanGoBack(window.history.length > 1);
      }
    },
    [hostKind],
  );

  const goBack = useCallback(() => {
    if (hostKind === 'desktop') {
      const prev = memoryRef.current.goBack();
      setPathname(prev);
      setCanGoBack(memoryRef.current.canGoBack());
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.back();
    }
  }, [hostKind]);

  // Validated shortcut forwarding from same-app sandboxed frames.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origins = allowedShortcutOrigins ?? [window.location.origin];
    const onMessage = (event: MessageEvent) => {
      const action = parseShortcutMessage(event, origins);
      if (!action) return;
      if (action === 'open-settings') navigate({ mode: 'Settings', settingsSection: 'Profile' });
      onShortcut?.(action);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [allowedShortcutOrigins, navigate, onShortcut]);

  const value = useMemo<CosmosNavigationContextValue>(
    () => ({
      hostKind,
      current: parseCosmosRoute(pathname),
      navigate,
      goBack,
      canGoBack,
    }),
    [hostKind, pathname, navigate, goBack, canGoBack],
  );

  return (
    <CosmosNavigationContext.Provider value={value}>
      {children}
    </CosmosNavigationContext.Provider>
  );
}

export function useCosmosNavigation(): CosmosNavigationContextValue {
  const ctx = useContext(CosmosNavigationContext);
  if (!ctx) {
    throw new Error('useCosmosNavigation must be used within a CosmosRouter');
  }
  return ctx;
}
