import React from 'react';

interface WorkspaceViewPopoverProps {
  open: boolean;
  onClose: () => void;
  onSelectMode: (mode: 'workspace' | 'profile' | 'ai' | 'settings') => void;
  onSignOut: () => void;
}

const MODES: readonly { id: string; label: string; icon: string }[] = [
  { id: 'workspace', label: 'Workspace', icon: '🏢' },
  { id: 'profile', label: 'Profile', icon: '👤' },
  { id: 'ai', label: 'AI', icon: '✨' },
  { id: 'settings', label: 'Global Settings', icon: '⚙️' },
];

export function WorkspaceViewPopover({ open, onClose, onSelectMode, onSignOut }: WorkspaceViewPopoverProps): JSX.Element {
  if (!open) return null;

  return (
    <div className="cosmos-workspace-popover" role="menu" aria-label="Workspace view">
      <div className="cosmos-workspace-popover-header">
        <h2>Workspace View</h2>
        <button type="button" className="cosmos-workspace-popover-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      <div className="cosmos-workspace-popover-list" role="menu">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            role="menuitem"
            className="cosmos-workspace-popover-item"
            onClick={() => { onSelectMode(mode.id as any); onClose(); }}
          >
            <span className="cosmos-workspace-popover-icon">{mode.icon}</span>
            <span className="cosmos-workspace-popover-label">{mode.label}</span>
          </button>
        ))}
      </div>
      <div className="cosmos-workspace-popover-divider" />
      <button type="button" className="cosmos-workspace-popover-item cosmos-workspace-popover-signout" onClick={() => { onSignOut(); onClose(); }}>
        <span className="cosmos-workspace-popover-icon">🚪</span>
        <span className="cosmos-workspace-popover-label">Log out</span>
      </button>
    </div>
  );
}