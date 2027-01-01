import React, { useState, type ReactNode } from 'react';
import { ScopeSwitcher } from './ScopeSwitcher.tsx';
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
  const [scopeOpen, setScopeOpen] = useState(false);

  return (
    <header className="cosmos-topbar" role="banner" data-testid="cosmos-topbar">
      <nav className="cosmos-nav" aria-label="Cosmos modes">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="cosmos-nav-btn"
            aria-current={mode === item.id ? 'page' : undefined}
            onClick={() => setMode(item.id)}
            data-testid={`topbar-mode-${item.id}`}
          >
            {item.label}
          </button>
        ))}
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
          Command palette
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