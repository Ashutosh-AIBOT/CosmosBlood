import React, { useState, type ReactNode } from 'react';
import { ScopeSwitcher } from './ScopeSwitcher.tsx';
import { WorkspaceViewPopover } from './WorkspaceViewPopover.tsx';
import { type ScopeTarget } from '../../shared/contracts/accessScope.ts';

interface CosmosTopBarProps {
  mode: string;
  setMode: (next: string) => void;
  dark: boolean;
  setDark: (next: boolean) => void;
  activeScope: ScopeTarget;
  onScopeSelect: (key: string) => void;
  mcpMode?: string;
  mcpPending?: number;
  apiStatus?: string;
  onOpenPalette: () => void;
  onSignOut: () => void;
  children?: ReactNode;
}

const MODES: readonly { id: string; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'profile', label: 'Profile' },
  { id: 'ai', label: 'AI' },
  { id: 'settings', label: 'Settings' },
];

export function CosmosTopBar({
  mode,
  setMode,
  dark,
  setDark,
  activeScope,
  onScopeSelect,
  mcpMode = 'review',
  mcpPending = 0,
  apiStatus = 'offline',
  onOpenPalette,
  onSignOut,
  children,
}: CosmosTopBarProps): JSX.Element {
  const [modeOpen, setModeOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);

  return (
    <header className="cosmos-topbar" role="banner" data-testid="cosmos-topbar">
      <nav className="cosmos-nav" aria-label="Cosmos modes">
        <button
          type="button"
          className="cosmos-nav-btn cosmos-mode-btn"
          aria-expanded={modeOpen}
          aria-haspopup="listbox"
          onClick={() => setModeOpen(!modeOpen)}
          data-testid="topbar-mode-btn"
        >
          <span className="cosmos-mode-icon">⊞</span>
          {MODES.find((m) => m.id === mode)?.label ?? 'Workspace'}
          <span className="cosmos-mode-caret">▾</span>
        </button>
        {modeOpen && (
          <WorkspaceViewPopover
            open={modeOpen}
            onClose={() => setModeOpen(false)}
            onSelectMode={(next) => setMode(next)}
            onSignOut={onSignOut}
          />
        )}
      </nav>

      <ScopeSwitcher
        active={activeScope}
        onScopeSelect={onScopeSelect}
        creatorUnlocked={false}
        onOpen={() => setScopeOpen(true)}
        onClose={() => setScopeOpen(false)}
      />

      <div className="cosmos-nav">
        <span className="cosmos-badge">
          MCP: {mcpMode} ({mcpPending} pending)
        </span>
        <span className="cosmos-badge">API: {apiStatus}</span>
        <button
          type="button"
          className="cosmos-nav-btn"
          onClick={onOpenPalette}
          title="Command palette (Ctrl+K)"
          data-testid="topbar-palette"
        >
          Palette
        </button>
        <button
          type="button"
          className="cosmos-nav-btn"
          onClick={() => setDark((d) => !d)}
          data-testid="topbar-theme"
        >
          {dark ? 'Light' : 'Dark'}
        </button>
        <button
          type="button"
          className="cosmos-nav-btn"
          onClick={onSignOut}
          data-testid="topbar-signout"
        >
          Sign out
        </button>
        {children && <span className="cosmos-topbar-children">{children}</span>}
      </div>
    </header>
  );
}