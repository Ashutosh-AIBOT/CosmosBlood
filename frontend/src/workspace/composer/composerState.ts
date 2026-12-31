export type ChatWorkMode = 'auto' | 'auto_review' | 'plan' | 'goal';

export interface ComposerLimits {
  maxSteps: number | null;
  maxSpendUsd: number | null;
}

export interface ComposerPickerSelection {
  providerId: string;
  modelId: string;
  reasoningEffort: string | null;
  connectionId: string | null;
  mode: ChatWorkMode;
  limits: ComposerLimits;
}

export interface DeferredModelSwitchState {
  pending: boolean;
  targetModelId: string;
  compactFirst: boolean;
}

/**
 * Reflow guard: skips expensive `textarea.style.height = 'auto'` writes
 * when typing on a single line within the capped single-line height.
 */
export function canSkipSingleLineResize(
  value: string,
  scrollHeight: number,
  singleLineMaxPx: number,
): boolean {
  return !value.includes('\n') && scrollHeight <= singleLineMaxPx;
}

/**
 * Arms a brief submit guard after a turn flips from busy -> idle so a click
 * landing on the Stop button as it turns into Send never submits accidentally.
 */
export function armStopToSendGuard(nowMs: number, windowMs = 180): number {
  return nowMs + windowMs;
}

export function isSubmitGuarded(nowMs: number, guardUntilMs: number): boolean {
  return nowMs < guardUntilMs;
}

/**
 * Double-toggle guard: prevents synthetic click events immediately following pointerdown
 * from reopening or immediately closing a picker menu.
 */
export function shouldIgnoreDoubleToggle(lastPointerDownMs: number | null, nowMs: number, windowMs = 120): boolean {
  if (lastPointerDownMs === null) return false;
  return nowMs - lastPointerDownMs < windowMs;
}

export function togglePlanMode(current: ChatWorkMode, priorNonPlan: ChatWorkMode = 'auto'): ChatWorkMode {
  return current === 'plan' ? priorNonPlan : 'plan';
}

export function planModelSwitch(
  selection: ComposerPickerSelection,
  targetModelId: string,
  isTurnStreaming: boolean,
  compactFirst = false,
): { selection: ComposerPickerSelection; deferred: DeferredModelSwitchState | null } {
  if (isTurnStreaming) {
    return {
      selection,
      deferred: { pending: true, targetModelId, compactFirst },
    };
  }
  return {
    selection: { ...selection, modelId: targetModelId },
    deferred: null,
  };
}
