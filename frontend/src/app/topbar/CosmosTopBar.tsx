import React, { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { WorkspaceViewPopover } from './WorkspaceViewPopover.tsx';
import { LevelOrbDropdown } from './LevelOrbDropdown.tsx';
import { AgentOrbitIcon, ChevronDownIcon, LevelIcon, ModeGridIcon } from './topbarIcons.tsx';
import { type Level, type ScopeTarget } from '../../shared/contracts/accessScope.ts';
import {
  appendCustomEntry,
  getLevelDropdownConfig,
  loadCustomHierarchyEntries,
  saveCustomHierarchyEntries,
  type CustomHierarchyEntry,
  type HierarchyCreateAction,
} from '../../shared/contracts/hierarchyCatalog.ts';

interface CosmosTopBarProps {
  mode: string;
  setMode: (next: string) => void;
  dark: boolean;
  setDark: (next: boolean) => void;
  activeScope: ScopeTarget;
  creatorUnlocked?: boolean;
  onScopeSelect: (key: string) => void;
  workspaces?: { id: string; label: string }[];
  companies?: { id: string; label: string }[];
  cards?: { id: string; title: string }[];
  onCreateCard?: (title: string) => void;
  mcpMode?: string;
  mcpPending?: number;
  apiStatus?: string;
  onOpenPalette: () => void;
  onSignOut: () => void;
  children?: ReactNode;
}

const MODE_LABELS: Record<string, string> = {
  workspace: 'Workspace',
  ai: 'AI Mode',
  profile: 'Profile',
  settings: 'Settings',
};

const ELEVATED_ORBS: readonly { level: Level; key: string; title: string }[] = [
  { level: 'Absolute', key: 'absolute', title: 'Absolute Authority' },
  { level: 'L1', key: 'scope:L1', title: 'The Void (L1)' },
  { level: 'L2', key: 'scope:L2:v1', title: 'Void 01 (L2)' },
  { level: 'L3', key: 'scope:L3', title: 'Galaxy (L3)' },
  { level: 'L4', key: 'scope:L4', title: 'Spiral Arm (L4)' },
  { level: 'L5', key: 'scope:L5', title: 'Star System (L5)' },
  { level: 'L6', key: 'scope:L6:earth', title: 'Planet / Earth (L6)' },
  { level: 'L7', key: 'scope:L7', title: 'Observatory Place (L7)' },
];

const USER_ORBS: readonly { level: Level; key: string; title: string }[] = [
  { level: 'L8', key: 'person:owner', title: 'Earthly Being Identity (L8)' },
  { level: 'L9', key: 'scope:L9', title: 'Workspace / Company (L9)' },
  { level: 'L10', key: 'scope:L10', title: 'Project Card (L10)' },
];

export function CosmosTopBar({
  mode,
  setMode,
  activeScope,
  creatorUnlocked = false,
  onScopeSelect,
  workspaces,
  companies,
  cards,
  onCreateCard,
  onSignOut,
}: CosmosTopBarProps): React.JSX.Element {
  const [modeOpen, setModeOpen] = useState(false);
  const [openOrb, setOpenOrb] = useState<Level | null>(null);
  const [customEntries, setCustomEntries] = useState<CustomHierarchyEntry[]>(() =>
    loadCustomHierarchyEntries(),
  );
  const modeBtnRef = useRef<HTMLButtonElement>(null);
  const orbRefs = useRef<Partial<Record<Level, HTMLButtonElement | null>>>({});

  const showLevelStrip = mode === 'workspace';
  const visibleOrbs = creatorUnlocked ? [...ELEVATED_ORBS, ...USER_ORBS] : USER_ORBS;

  useEffect(() => {
    if (!showLevelStrip && openOrb !== null) {
      setOpenOrb(null);
    }
  }, [showLevelStrip, openOrb]);

  const dropdownConfig = useMemo(() => {
    if (!openOrb || !showLevelStrip) return null;
    return getLevelDropdownConfig(openOrb, {
      personName: activeScope.personName,
      activeScopeId: activeScope.scopeId,
      workspaces,
      companies,
      cards,
      customEntries,
    });
  }, [openOrb, showLevelStrip, activeScope.personName, activeScope.scopeId, workspaces, companies, cards, customEntries]);

  const handleCreateItem = (action: HierarchyCreateAction, name: string, sectionIndex: number) => {
    if (!openOrb) return;
    if (action.id === 'create-card' && onCreateCard) {
      onCreateCard(name);
      return;
    }
    const next = appendCustomEntry(customEntries, openOrb, sectionIndex, action.targetLevel, name);
    setCustomEntries(next);
    saveCustomHierarchyEntries(next);
  };

  return (
    <header className="cosmos-topbar" role="banner" data-testid="cosmos-topbar">
      <div className="cosmos-nav">
        <button
          ref={modeBtnRef}
          type="button"
          className={`cosmos-mode-rect-btn${modeOpen ? ' is-open' : ''}`}
          aria-expanded={modeOpen}
          aria-haspopup="menu"
          onClick={() => {
            setOpenOrb(null);
            setModeOpen((o) => !o);
          }}
          title="Switch mode"
          data-testid="topbar-mode-btn"
        >
          <span className="cosmos-mode-rect-icon"><ModeGridIcon /></span>
          <span className="cosmos-mode-rect-label">{MODE_LABELS[mode] ?? 'Workspace'}</span>
          <span className="cosmos-mode-rect-caret"><ChevronDownIcon /></span>
        </button>

        <WorkspaceViewPopover
          open={modeOpen}
          anchorEl={modeBtnRef.current}
          activeMode={mode}
          onClose={() => setModeOpen(false)}
          onSelectMode={(next) => setMode(next)}
          onSignOut={onSignOut}
        />

        <button
          type="button"
          className={`cosmos-level-orb cosmos-level-orb-agent${mode === 'ai' ? ' is-active' : ''}`}
          onClick={() => {
            setModeOpen(false);
            setOpenOrb(null);
            setMode('ai');
          }}
          title="Open Cosmos Agent (AI Mode)"
          aria-label="Open Cosmos Agent (AI Mode)"
          aria-pressed={mode === 'ai'}
          data-testid="topbar-agent-orb"
        >
          <AgentOrbitIcon />
        </button>

        {showLevelStrip && (
          <>
            <span className="cosmos-topbar-divider" aria-hidden="true" />
            <div className="cosmos-level-orb-strip" role="navigation" aria-label="Cosmic hierarchy levels">
              {visibleOrbs.map((orb) => {
                const isActive = activeScope.level === orb.level;
                const isOpen = openOrb === orb.level;
                return (
                  <button
                    key={orb.key}
                    ref={(el) => {
                      orbRefs.current[orb.level] = el;
                    }}
                    type="button"
                    className={`cosmos-level-orb${isActive ? ' is-active' : ''}${isOpen ? ' is-open' : ''}`}
                    onClick={() => {
                      setModeOpen(false);
                      setOpenOrb((prev) => (prev === orb.level ? null : orb.level));
                    }}
                    title={orb.title}
                    aria-label={orb.title}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-pressed={isActive}
                    data-testid={`topbar-orb-${orb.level}`}
                  >
                    <LevelIcon level={orb.level} />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {dropdownConfig && openOrb && (
          <LevelOrbDropdown
            config={dropdownConfig}
            anchorEl={orbRefs.current[openOrb] ?? null}
            isCurrentLevel={activeScope.level === openOrb}
            onSelectScope={(key) => {
              setMode('workspace');
              onScopeSelect(key);
            }}
            onCreateItem={handleCreateItem}
            onClose={() => setOpenOrb(null)}
          />
        )}
      </div>
    </header>
  );
}
