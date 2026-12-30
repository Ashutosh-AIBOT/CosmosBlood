import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  computeClampedPopoverRect,
  resolvePortalMount,
  type ClampedPopoverRect,
  type PopoverSize,
  type RectLike,
  type ViewportMetrics,
} from './portalLogic.ts';

export { computeClampedPopoverRect, resolvePortalMount };
export type { ClampedPopoverRect, PopoverSize, RectLike, ViewportMetrics };

export interface PortalProps {
  anchorEl?: HTMLElement | null;
  children: ReactNode;
}

export function Portal({ anchorEl, children }: PortalProps) {
  const [mount, setMount] = useState<HTMLElement | null>(() => {
    if (typeof document === 'undefined') return null;
    return resolvePortalMount(anchorEl, document.body);
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setMount(resolvePortalMount(anchorEl, document.body));
  }, [anchorEl]);

  if (!mount) return null;
  return createPortal(children, mount);
}
