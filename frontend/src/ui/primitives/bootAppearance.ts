import {
  PALETTE_IDS,
  applyAppearanceToDocument,
  resolveSystemTheme,
  type AppearanceVarsInput,
  type PaletteId,
} from '../tokens/palettes.ts';

export const APPEARANCE_STORAGE_KEY = 'cosmos:appearance:v1';
export const BOOT_TIMEOUT_MS = 150;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEFAULT_APPEARANCE: AppearanceVarsInput = {
  palette: 'cosmos-clay',
  theme: 'dark',
  contrast: 'standard',
  density: 'comfortable',
  radius: 'default',
};

function isPaletteId(value: unknown): value is PaletteId {
  return typeof value === 'string' && (PALETTE_IDS as readonly string[]).includes(value);
}

function sanitizeAppearance(raw: unknown, fallback: AppearanceVarsInput): AppearanceVarsInput {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  return {
    palette: isPaletteId(obj.palette) ? obj.palette : fallback.palette,
    theme: obj.theme === 'light' || obj.theme === 'dark' ? obj.theme : fallback.theme,
    contrast: obj.contrast === 'standard' || obj.contrast === 'high' ? obj.contrast : fallback.contrast,
    density:
      obj.density === 'compact' || obj.density === 'comfortable' || obj.density === 'roomy'
        ? obj.density
        : fallback.density,
    radius:
      obj.radius === 'sharp' || obj.radius === 'default' || obj.radius === 'rounded'
        ? obj.radius
        : fallback.radius,
  };
}

export function readCachedAppearance(
  storage?: StorageLike | null,
  prefersDark = true,
): AppearanceVarsInput {
  const fallback: AppearanceVarsInput = {
    ...DEFAULT_APPEARANCE,
    theme: resolveSystemTheme(prefersDark),
  };
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return fallback;
  try {
    const raw = store.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return fallback;
    return sanitizeAppearance(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

export interface BootAppearanceOptions {
  root: HTMLElement;
  fetchAppearance: () => Promise<AppearanceVarsInput>;
  storage?: StorageLike | null;
  timeoutMs?: number;
  prefersDark?: boolean;
}

/** Applies cached appearance immediately if fetch exceeds timeoutMs (default 150ms) to avoid FOUC. */
export async function bootAppearance(options: BootAppearanceOptions): Promise<AppearanceVarsInput> {
  const timeoutMs = options.timeoutMs ?? BOOT_TIMEOUT_MS;
  const cached = readCachedAppearance(options.storage, options.prefersDark ?? true);

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<AppearanceVarsInput>((resolve) => {
    timer = setTimeout(() => resolve(cached), timeoutMs);
  });

  let resolved: AppearanceVarsInput;
  try {
    const fetched = await Promise.race([options.fetchAppearance(), timeoutPromise]);
    resolved = sanitizeAppearance(fetched, cached);
  } catch {
    resolved = cached;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }

  applyAppearanceToDocument(options.root, resolved);
  try {
    const store = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(resolved));
  } catch {
    // Storage quota or privacy mode must never block frame 1 paint.
  }
  return resolved;
}
