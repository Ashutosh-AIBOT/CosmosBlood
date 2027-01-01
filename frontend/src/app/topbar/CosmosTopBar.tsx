import React, { useState, type ReactNode } from 'react';
import { ScopeSwitcher } from './ScopeSwitcher.tsx';
import { WorkspaceViewPopover } from './WorkspaceViewPopover.tsx';
import { type Level, type ScopeTarget } from '../../shared/contracts/accessScope.ts';

interface CosmosTopBarProps {
  mode: string;
  setMode: (next: string) => void;
  dark: boolean;
  setDark: (next: boolean) => void;
  activeScope: ScopeTarget;
  creatorUnlocked?: boolean;
  onScopeSelect: (key: string) => void;
  mcpMode?: string;
  mcpPending?: number;
  apiStatus?: string;
  onOpenPalette: () => void;
  onSignOut: () => void;
  children?: ReactNode;
}

const ELEVATED_ORBS: readonly { level: Level; key: string; icon: string; title: string }[] = [
  { level: 'Absolute', key: 'absolute', icon: '◐', title: 'Absolute Authority' },
  { level: 'L1', key: 'scope:L1', icon: '∅', title: 'The Void (L1)' },
  { level: 'L2', key: 'scope:L2:v1', icon: '◍', title: 'Void 01 (L2)' },
  { level: 'L3', key: 'scope:L3', icon: '🌌', title: 'Galaxy (L3)' },
  { level: 'L4', key: 'scope:L4', icon: '🌀', title: 'Spiral Arm (L4)' },
  { level: 'L5', key: 'scope:L5', icon: '★', title: 'Star System (L5)' },
  { level: 'L6', key: 'scope:L6:earth', icon: '🌍', title: 'Planet / Earth (L6)' },
  { level: 'L7', key: 'scope:L7', icon: '⌖', title: 'Observatory Place (L7)' },
];

const USER_ORBS: readonly { level: Level; key: string; icon: string; title: string }[] = [
  { level: 'L8', key: 'person:owner', icon: '●', title: 'Earthly Being Identity (L8)' },
  { level: 'L9', key: 'scope:L9', icon: '▣', title: 'Workspace / Company (L9)' },
  { level: 'L10', key: 'scope:L10', icon: '◫', title: 'Project Card (L10)' },
];

export function CosmosTopBar({
  mode,
  setMode,
  dark,
  setDark,
  activeScope,
  creatorUnlocked = false,
  onScopeSelect,
  apiStatus = 'offline',
  onOpenPalette,
  onSignOut,
  children,
}: CosmosTopBarProps): React.JSX.Element {
  const [modeOpen, setModeOpen] = useState(false);
  const [pinned, setPinned] = useState(false);

  const visibleOrbs = creatorUnlocked ? [...ELEVATED_ORBS, ...USER_ORBS] : USER_ORBS;

  return (
    <header className="cosmos-topbar" role="banner" data-testid="cosmos-topbar">
      <div className="cosmos-nav">
        <button
          type="button"
          className="cosmos-level-orb cosmos-level-orb-mode"
          aria-expanded={modeOpen}
          aria-haspopup="menu"
          onClick={() => setModeOpen((o) => !o)}
          title="Workspace view & modes"
          data-testid="topbar-mode-btn"
        >
          ⊞
        </button>
        {modeOpen && (
          <WorkspaceViewPopover
            open={modeOpen}
            onClose={() => setModeOpen(false)}
            onSelectMode={(next) => setMode(next)}
            onSignOut={onSignOut}
          />
        )}
        <button
          type="button"
          className={`cosmos-level-orb${pinned ? ' is-active' : ''}`}
          onClick={() => setPinned((p) => !p)}
          title={pinned ? 'Unpin active view' : 'Pin active view'}
          aria-pressed={pinned}
        >
          📌
        </button>
        <button
          type="button"
          className={`cosmos-level-orb cosmos-level-orb-agent${mode === 'ai' ? ' is-active' : ''}`}
          onClick={() => setMode('ai')}
          title="Open Cosmos Agent (AI Mode)"
          data-testid="topbar-agent-orb"
        >
          ◎
        </button>

        <div className="cosmos-level-orb-strip" role="navigation" aria-label="Cosmic hierarchy levels">
          {visibleOrbs.map((orb) => {
            const isActive = activeScope.level === orb.level;
            return (
              <button
                key={orb.key}
                type="button"
                className={`cosmos-level-orb${isActive ? ' is-active' : ''}`}
                onClick={() => {
                  setMode('workspace');
                  onScopeSelect(orb.key);
                }}
                title={orb.title}
                aria-label={orb.title}
                aria-pressed={isActive}
                data-testid={`topbar-orb-${orb.level}`}
              >
                {orb.icon}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cosmos-nav">
        <ScopeSwitcher
          active={activeScope}
          onScopeSelect={(key) => {
            setMode('workspace');
            onScopeSelect(key);
          }}
          creatorUnlocked={creatorUnlocked}
        />
        <span className="cosmos-badge">API: {apiStatus}</span>
        <button
          type="button"
          className="cosmos-nav-btn"
          onClick={onOpenPalette}
          title="Command palette (Ctrl+K)"
          data-testid="topbar-palette"
        >
          ⌘K
        </button>
        <button
          type="button"
          className="cosmos-nav-btn"
          onClick={() => setDark((d) => !d)}
          data-testid="topbar-theme"
          title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {dark ? '☀' : '☾'}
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
