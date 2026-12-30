import { SEMANTIC_TOKEN_KEYS } from '../tokens/palettes.ts';

export interface XtermThemePalette {
  background: string;
  foreground: string;
  cursor: string;
  selectionBackground: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
}

export interface HostThemeMessage {
  type: 'cosmos:host-theme-changed';
  theme: string;
  palette: string;
  contrast: string;
  tokens: Record<string, string>;
}

const OBSERVED_ATTRS = ['style', 'data-theme', 'data-palette', 'data-contrast'];

export interface StyleReaderLike {
  getPropertyValue(name: string): string;
}

export function readSemanticTokenMap(style: StyleReaderLike): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of SEMANTIC_TOKEN_KEYS) {
    out[key] = style.getPropertyValue(key).trim();
  }
  return out;
}

/** Signature covers ONLY the 22 semantic tokens so layout vars (--native-inline-end) never trigger updates. */
export function computeTokenSignature(style: StyleReaderLike): string {
  return SEMANTIC_TOKEN_KEYS.map((key) => `${key}=${style.getPropertyValue(key).trim()}`).join(';');
}

export function terminalThemeFromStyle(style: StyleReaderLike): XtermThemePalette {
  const get = (k: string) => style.getPropertyValue(k).trim();
  return {
    background: get('--page'),
    foreground: get('--text'),
    cursor: get('--primary'),
    selectionBackground: get('--selected'),
    red: get('--danger'),
    green: get('--green'),
    yellow: get('--word-change'),
    blue: get('--syntax-property'),
    magenta: get('--syntax-keyword'),
    cyan: get('--accent'),
  };
}

export interface BridgeEnv {
  root: Element;
  getComputedStyle: (el: Element) => StyleReaderLike;
  createObserver: (cb: () => void) => {
    observe(target: Element, options: { attributes: boolean; attributeFilter: string[] }): void;
    disconnect(): void;
  };
  requestAnimationFrame: (cb: () => void) => number;
  cancelAnimationFrame: (id: number) => void;
}

function defaultEnv(): BridgeEnv | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (typeof MutationObserver === 'undefined') return null;
  return {
    root: document.documentElement,
    getComputedStyle: (el) => window.getComputedStyle(el),
    createObserver: (cb) => new MutationObserver(cb),
    requestAnimationFrame: (cb) => window.requestAnimationFrame(cb),
    cancelAnimationFrame: (id) => window.cancelAnimationFrame(id),
  };
}

function createSignatureWatcher(
  onChange: (style: StyleReaderLike) => void,
  env: BridgeEnv,
): () => void {
  let rafId: number | null = null;
  let lastSig = computeTokenSignature(env.getComputedStyle(env.root));

  const flush = () => {
    rafId = null;
    const style = env.getComputedStyle(env.root);
    const sig = computeTokenSignature(style);
    if (sig === lastSig) return;
    lastSig = sig;
    onChange(style);
  };

  const observer = env.createObserver(() => {
    if (rafId !== null) return;
    rafId = env.requestAnimationFrame(flush);
  });
  observer.observe(env.root, { attributes: true, attributeFilter: OBSERVED_ATTRS });

  return () => {
    if (rafId !== null) {
      env.cancelAnimationFrame(rafId);
      rafId = null;
    }
    observer.disconnect();
  };
}

export function subscribeXtermTheme(
  onTheme: (theme: XtermThemePalette) => void,
  envOverride?: BridgeEnv,
): () => void {
  const env = envOverride ?? defaultEnv();
  if (!env) return () => {};
  onTheme(terminalThemeFromStyle(env.getComputedStyle(env.root)));
  return createSignatureWatcher((style) => onTheme(terminalThemeFromStyle(style)), env);
}

export interface IframeRefLike {
  current: {
    contentWindow?: { postMessage(message: HostThemeMessage, targetOrigin: string): void } | null;
  } | null;
}

export function subscribeIframeThemeBridge(
  iframeRef: IframeRefLike,
  targetOrigin: string,
  envOverride?: BridgeEnv,
): () => void {
  const env = envOverride ?? defaultEnv();
  if (!env) return () => {};

  const post = (style: StyleReaderLike) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const msg: HostThemeMessage = {
      type: 'cosmos:host-theme-changed',
      theme: env.root.getAttribute('data-theme') ?? 'light',
      palette: env.root.getAttribute('data-palette') ?? 'cosmos-clay',
      contrast: env.root.getAttribute('data-contrast') ?? 'standard',
      tokens: readSemanticTokenMap(style),
    };
    win.postMessage(msg, targetOrigin);
  };

  post(env.getComputedStyle(env.root));
  return createSignatureWatcher(post, env);
}

export interface AnimatableElementLike {
  getAnimations?: () => Array<{ startTime: number | null }>;
}

export function syncShimmerPhase(
  el: AnimatableElementLike | null,
  prefersReducedMotion?: boolean,
): void {
  if (!el || typeof el.getAnimations !== 'function') return;
  const reduced =
    prefersReducedMotion ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced) return;

  for (const anim of el.getAnimations()) {
    anim.startTime = 0;
  }
}
