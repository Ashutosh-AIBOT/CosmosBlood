export type CardMode = 'normal' | 'agent' | 'system';

export interface CardLayoutState {
  cardId: string;
  mode: CardMode;
  splitEnabled: boolean;
  splitRatio: number;
  revision: number;
}

export const SPLIT_RATIO_MIN = 20;
export const SPLIT_RATIO_MAX = 80;
export const SPLIT_RATIO_DEFAULT = 50;

export function clampSplitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return SPLIT_RATIO_DEFAULT;
  return Math.max(SPLIT_RATIO_MIN, Math.min(SPLIT_RATIO_MAX, Math.round(ratio)));
}

/**
 * Uniform visibility across EVERY card type (normal, coding, social, company) —
 * zero legacy inversion branches.
 */
export function resolveCardModeVisibility(
  mode: CardMode,
  splitEnabled: boolean,
): { showPrimary: boolean; showAgent: boolean; showSystem: boolean; stackVertical: boolean } {
  if (mode === 'normal') {
    return { showPrimary: true, showAgent: false, showSystem: false, stackVertical: false };
  }
  if (mode === 'agent') {
    return { showPrimary: splitEnabled, showAgent: true, showSystem: false, stackVertical: false };
  }
  return { showPrimary: splitEnabled, showAgent: false, showSystem: true, stackVertical: false };
}

export function shouldStackSplitVertically(viewportWidthPx: number, splitEnabled: boolean): boolean {
  return splitEnabled && viewportWidthPx < 720;
}

export function nextCardMode(mode: CardMode): CardMode {
  if (mode === 'normal') return 'agent';
  if (mode === 'agent') return 'system';
  return 'normal';
}
