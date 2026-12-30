/* Pure zero-dependency helpers for Portal, Dialog, and Select geometry & guards. */

export interface RectLike {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface PopoverSize {
  width: number;
  height: number;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  nativeInlineEndPx: number;
}

export interface ClampedPopoverRect {
  top: number;
  left: number;
  placement: 'bottom' | 'top';
}

const EDGE_MARGIN_PX = 8;
const ANCHOR_GAP_PX = 4;

export function computeClampedPopoverRect(
  triggerRect: RectLike,
  menuSize: PopoverSize,
  viewport: ViewportMetrics,
  align: 'start' | 'end' = 'start',
): ClampedPopoverRect {
  const spaceBelow = viewport.height - triggerRect.bottom - EDGE_MARGIN_PX;
  const spaceAbove = triggerRect.top - EDGE_MARGIN_PX;
  const openAbove = spaceBelow < menuSize.height + ANCHOR_GAP_PX && spaceAbove > spaceBelow;
  const placement: 'bottom' | 'top' = openAbove ? 'top' : 'bottom';

  const rawTop = openAbove
    ? triggerRect.top - menuSize.height - ANCHOR_GAP_PX
    : triggerRect.bottom + ANCHOR_GAP_PX;
  const maxTop = Math.max(EDGE_MARGIN_PX, viewport.height - menuSize.height - EDGE_MARGIN_PX);
  const top = Math.min(Math.max(EDGE_MARGIN_PX, rawTop), maxTop);

  const rawLeft = align === 'end' ? triggerRect.right - menuSize.width : triggerRect.left;
  const rightLimit = viewport.width - Math.max(0, viewport.nativeInlineEndPx) - EDGE_MARGIN_PX;
  const maxLeft = Math.max(EDGE_MARGIN_PX, rightLimit - menuSize.width);
  const left = Math.min(Math.max(EDGE_MARGIN_PX, rawLeft), maxLeft);

  return { top, left, placement };
}

export interface MountTargetLike {
  closest(selector: string): MountTargetLike | null;
}

export function resolvePortalMount<T extends MountTargetLike>(
  anchorEl: T | null | undefined,
  fallbackBody: T,
): T {
  const dialog = anchorEl?.closest('dialog, [role="dialog"]') as T | null | undefined;
  return dialog ?? fallbackBody;
}

export interface ToggleGuard {
  onPointerDown(): void;
  shouldToggleOnClick(): boolean;
  reset(): void;
}

export function createDoubleToggleGuard(): ToggleGuard {
  let pointerHandled = false;
  return {
    onPointerDown() {
      pointerHandled = true;
    },
    shouldToggleOnClick() {
      if (pointerHandled) {
        pointerHandled = false;
        return false;
      }
      return true;
    },
    reset() {
      pointerHandled = false;
    },
  };
}

export function getNextOptionIndex(
  options: ReadonlyArray<{ disabled?: boolean }>,
  currentIndex: number,
  delta: 1 | -1,
): number {
  const len = options.length;
  if (len === 0) return -1;
  for (let step = 1; step <= len; step += 1) {
    const idx = (currentIndex + delta * step + len) % len;
    if (!options[idx]?.disabled) return idx;
  }
  return -1;
}
