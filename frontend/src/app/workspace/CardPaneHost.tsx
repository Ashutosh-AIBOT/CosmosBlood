import React from 'react';
import type { CardState, WorkspaceMode } from './workspaceStore.ts';
import { ScopeCardView, type ScopeCardData } from './ScopeCardView.tsx';
import { ProjectCardView } from './ProjectCardView.tsx';
import './scopeCard.css';

interface CardPaneHostProps {
  card: CardState;
  active: boolean;
  activeScope: { level: string; label: string; scopeId: string | null; entityId: string | null; personName?: string };
  creatorUnlocked: boolean;
  onSelect: () => void;
  onSetMode: (mode: WorkspaceMode) => void;
  onSelectScope?: (key: string) => void;
  onCreateCard?: () => void;
}

const MODES: WorkspaceMode[] = ['Normal', 'Code', 'System'];
const HIGH_LEVELS = new Set(['Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7']);

function buildScopeCardData(
  scope: CardPaneHostProps['activeScope'],
  card: CardState,
  onSelectScope: (key: string) => void,
  onCreateCard: () => void,
): ScopeCardData {
  const lvl = scope.level;
  if (lvl === 'Absolute') {
    return {
      levelCode: 'ABS',
      icon: '◐',
      title: 'Absolute',
      subtitle: 'Root observer authority across all authorized layers',
      statusText: 'All systems nominal',
      kpis: [{ label: 'Void Instances', value: 3 }, { label: 'Active Level', value: 'ABS' }],
      sectionTitle: 'Direct Access',
      items: [{ id: 'scope:L1', label: 'The Void', subtitle: 'Open root void layer', icon: '∅', onSelect: onSelectScope }],
    };
  }
  if (lvl === 'L1') {
    return {
      levelCode: 'L1',
      icon: '∅',
      title: 'The Void',
      subtitle: '3 items inside The Void.',
      statusText: 'All good — 0 new findings (0/0 repos synced)',
      actions: [{ id: 'open-void-ai', label: 'Open Void AI', icon: '◎', onClick: () => onSelectScope('scope:L2:v1') }],
      kpis: [{ label: 'Voids', value: 3 }, { label: 'Active', value: 1 }],
      sectionTitle: 'Inside The Void (3)',
      items: [
        { id: 'scope:L2:v1', label: 'Void 01', subtitle: 'our universe', icon: '◐', active: true, onSelect: onSelectScope },
        { id: 'scope:L2:v2', label: 'Void 02', subtitle: 'coming soon', icon: '◐', badge: 'Soon', disabled: true, onSelect: onSelectScope },
        { id: 'scope:L2:v3', label: 'Void 03', subtitle: 'coming soon', icon: '◐', badge: 'Soon', disabled: true, onSelect: onSelectScope },
      ],
    };
  }
  if (lvl === 'L8') {
    const displayName = scope.personName ?? 'Owner';
    return {
      levelCode: 'L8',
      icon: '●',
      avatarText: displayName.charAt(0).toUpperCase(),
      title: `Earthly Being Identity: ${displayName}`,
      subtitle: 'Central hub for Workspaces, Companies & Cosmos Agent.',
      actions: [{ id: 'open-workspace', label: 'Open Workspace (L9)', icon: '▣', primary: true, onClick: () => onSelectScope('scope:L9') }],
      kpis: [
        { label: 'Working Spaces', value: 1 },
        { label: 'Companies', value: 0 },
        { label: 'Profiles', value: 1 },
        { label: 'Project Cards', value: 1 },
      ],
      sectionTitle: 'Identity Pillars',
      items: [
        { id: 'scope:L9', label: 'Working Spaces', subtitle: 'Open workspace & project cards', icon: '▣', onSelect: onSelectScope },
        { id: 'scope:L10', label: card.title, subtitle: 'Open active project card', icon: '◫', onSelect: onSelectScope },
      ],
    };
  }
  if (lvl === 'L9') {
    return {
      levelCode: 'L9',
      icon: '▣',
      title: scope.label,
      subtitle: 'Multi-profile workspace & L10 project cards.',
      actions: [
        { id: 'add-login-account', label: 'Add / Login Account', icon: '+', onClick: () => {} },
        { id: 'new-project-card', label: 'New Card', icon: '◫', primary: true, onClick: onCreateCard },
      ],
      kpis: [{ label: 'Profiles', value: 1 }, { label: 'Project Cards', value: 1 }],
      sectionTitle: 'Project Cards (L10)',
      items: [{ id: 'scope:L10', label: card.title, subtitle: 'Open L10 Project Card', icon: '◫', onSelect: onSelectScope }],
      emptyText: 'No project cards yet. Create your first card.',
    };
  }
  const nextMap: Record<string, { key: string; label: string; icon: string }> = {
    L2: { key: 'scope:L3', label: 'Milky Way', icon: '◈' },
    L3: { key: 'scope:L4', label: 'Orion Spur', icon: '◎' },
    L4: { key: 'scope:L5', label: 'Solar System', icon: '★' },
    L5: { key: 'scope:L6:earth', label: 'Earth', icon: '◉' },
    L6: { key: 'scope:L7', label: 'Observatory', icon: '⌖' },
    L7: { key: 'person:owner', label: 'Earthly Being Identity', icon: '●' },
  };
  const next = nextMap[lvl];
  return {
    levelCode: lvl,
    icon: next?.icon ?? '◐',
    title: scope.label,
    subtitle: 'Scoped cosmic level overview.',
    kpis: [{ label: 'Children', value: next ? 1 : 0 }, { label: 'Status', value: 'Active' }],
    sectionTitle: 'Inside This Scope',
    items: next ? [{ id: next.key, label: next.label, icon: next.icon, onSelect: onSelectScope }] : [],
  };
}

export function CardPaneHost({
  card,
  active,
  activeScope,
  creatorUnlocked,
  onSelect,
  onSetMode,
  onSelectScope = () => {},
  onCreateCard = () => {},
}: CardPaneHostProps): React.JSX.Element {
  const levelLabel = activeScope.level === 'Absolute' ? 'ABS' : `L${activeScope.level.slice(1)}`;
  const breadcrumb = `cosmos://${activeScope.level.toLowerCase()}/${activeScope.entityId ?? activeScope.scopeId ?? 'home'}`;
  const showPersonalName = creatorUnlocked && !HIGH_LEVELS.has(activeScope.level);
  const passportLabel = showPersonalName ? `${activeScope.label} · ${activeScope.personName ?? 'Owner'}` : activeScope.label;

  return (
    <section
      className={`cosmos-card-pane-host ${active ? 'cosmos-card-pane-active' : ''}`}
      aria-label={`Card ${card.title}`}
      data-testid={`card-pane-${card.id}`}
    >
      <div className="cosmos-card-today-strip">
        <span className="cosmos-card-badge">{levelLabel}</span>
        <span className="cosmos-card-title">{card.title}</span>
        <span className="cosmos-card-breadcrumb">{breadcrumb}</span>
        <span className="cosmos-card-badge">MCP: ready</span>
      </div>
      <div className="cosmos-card-passport">
        <span className="cosmos-passport-label">Scope</span>
        <span className="cosmos-passport-value">{passportLabel}</span>
      </div>
      <div className="cosmos-card-mode-switcher">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            className={`cosmos-mode-pill${card.mode === m ? ' cosmos-mode-pill-active' : ''}`}
            onClick={() => onSetMode(m)}
            aria-pressed={card.mode === m}
            data-testid={`card-mode-${m}`}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="cosmos-card-body">
        {activeScope.level === 'L10' ? (
          <ProjectCardView
            id={card.id}
            label={card.title}
            workspaceLabel="Workspace"
            onBackToWorkspace={() => onSelectScope('scope:L9')}
          />
        ) : (
          <ScopeCardView data={buildScopeCardData(activeScope, card, onSelectScope, onCreateCard)} />
        )}
        <button type="button" className="cosmos-card-select" onClick={onSelect}>
          Focus card
        </button>
      </div>
    </section>
  );
}
