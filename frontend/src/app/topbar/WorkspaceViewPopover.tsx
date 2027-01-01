import React, { useEffect, useRef, useState } from 'react';
import { Portal } from '../../ui/primitives/Portal.tsx';

interface WorkspaceViewPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  activeMode: string;
  onClose: () => void;
  onSelectMode: (mode: 'workspace' | 'profile' | 'ai' | 'settings') => void;
  onSignOut: () => void;
}

const MODES: readonly { id: 'workspace' | 'profile' | 'ai' | 'settings'; label: string; icon: string }[] = [
  { id: 'workspace', label: 'Workspace', icon: '▣' },
  { id: 'profile', label: 'Profile', icon: '👤' },
  { id: 'ai', label: 'AI Mode', icon: '◎' },
  { id: 'settings', label: 'Global Settings', icon: '⚙' },
];

export function WorkspaceViewPopover({
  open,
  anchorEl,
  activeMode,
  onClose,
  onSelectMode,
  onSignOut,
}: WorkspaceViewPopoverProps): React.JSX.Element | null {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!open || !anchorEl) return;
    const update = () => {
      const rect = anchorEl.getBoundingClientRect();
      setPos({ top: rect.bottom + 6, left: Math.max(8, rect.left) });
    };
    update();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (anchorEl.contains(target) || menuRef.current?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', update);
    };
  }, [open, anchorEl, onClose]);

  if (!open || !anchorEl) return null;

  return (
    <Portal anchorEl={anchorEl}>
      <div
        ref={menuRef}
        className="cosmos-workspace-popover"
        style={pos ? { top: pos.top, left: pos.left } : undefined}
        role="menu"
        aria-label="Workspace view"
        data-testid="workspace-view-popover"
      >
        <div className="cosmos-workspace-popover-header">
          <h2>Workspace View</h2>
          <button type="button" className="cosmos-workspace-popover-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="cosmos-workspace-popover-list" role="none">
          {MODES.map((m) => {
            const selected = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="menuitem"
                className={`cosmos-workspace-popover-item${selected ? ' is-active' : ''}`}
                onClick={() => {
                  onSelectMode(m.id);
                  onClose();
                }}
                data-testid={`mode-menu-${m.id}`}
              >
                <span className="cosmos-workspace-popover-icon">{m.icon}</span>
                <span className="cosmos-workspace-popover-label">{m.label}</span>
                {selected && <span className="cosmos-workspace-popover-check">✓</span>}
              </button>
            );
          })}
        </div>
        <div className="cosmos-workspace-popover-divider" />
        <button
          type="button"
          role="menuitem"
          className="cosmos-workspace-popover-item cosmos-workspace-popover-signout"
          onClick={() => {
            onSignOut();
            onClose();
          }}
        >
          <span className="cosmos-workspace-popover-icon">↪</span>
          <span className="cosmos-workspace-popover-label">Log out</span>
        </button>
      </div>
    </Portal>
  );
}
