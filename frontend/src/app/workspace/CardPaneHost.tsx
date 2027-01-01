import React from 'react';
import type { CardState, WorkspaceMode } from './workspaceStore.ts';
import { VoidCardView } from './voidCardView.tsx';
import { CosmosLevelCardView } from './cosmosLevelCardView.tsx';
import { PlanetCardView } from './planetCardView.tsx';
import { PlaceCardView } from './placeCardView.tsx';
import { IdentityCardView } from './identityCardView.tsx';
import { WorkspaceLevelCardView } from './workspaceLevelCardView.tsx';
import { ProjectCardView } from './projectCardView.tsx';
import './voidLevelCard.css';
import './planetPlaceCard.css';
import './identityCard.css';
import './workspaceLevelCard.css';
import './projectCard.css';

interface CardPaneHostProps {
  card: CardState;
  active: boolean;
  activeScope: { level: string; label: string; scopeId: string | null; entityId: string | null; personName?: string };
  creatorUnlocked: boolean;
  onSelect: () => void;
  onSetMode: (mode: WorkspaceMode) => void;
}

const MODES: WorkspaceMode[] = ['Normal', 'Code', 'System'];

const HIGH_LEVELS = new Set(['Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7']);

const LEVEL_CHILDREN: Record<string, { id: string; label: string }[]> = {
  L2: [{ id: 'galaxy-milky-way', label: 'Milky Way' }],
  L3: [{ id: 'arm-orion', label: 'Orion Spur' }],
  L4: [{ id: 'system-solar', label: 'Solar System' }],
  L5: [{ id: 'body-earth', label: 'Earth' }],
};

export function CardPaneHost({
  card,
  active,
  activeScope,
  creatorUnlocked,
  onSelect,
  onSetMode,
}: CardPaneHostProps): JSX.Element {
  const levelLabel = activeScope.level === 'Absolute' ? 'ABS' : `L${activeScope.level.slice(1)}`;
  const breadcrumb = `cosmos://${activeScope.level.toLowerCase()}/${activeScope.entityId ?? activeScope.scopeId ?? 'home'}`;
  const showPersonalName = creatorUnlocked && !HIGH_LEVELS.has(activeScope.level);
  const passportLabel = showPersonalName ? `${activeScope.label} · ${activeScope.personName ?? 'Owner'}` : activeScope.label;

  const voidCard = activeScope.level === 'L1' ? (
    <VoidCardView activeVoid="v1" onOpenVoidAI={() => {}} />
  ) : null;

  const cosmosCard = ['L2', 'L3', 'L4', 'L5'].includes(activeScope.level) ? (
    <CosmosLevelCardView
      level={activeScope.level as 'L2' | 'L3' | 'L4' | 'L5'}
      label={activeScope.label}
      children={LEVEL_CHILDREN[activeScope.level] ?? []}
    />
  ) : null;

  const planetCard = activeScope.level === 'L6' ? (
    <PlanetCardView label={activeScope.label} personCount={0} placeCount={0} />
  ) : null;

  const placeCard = activeScope.level === 'L7' ? (
    <PlaceCardView label={activeScope.label} identityCount={0} />
  ) : null;

  const identityCard = activeScope.level === 'L8' ? (
    <IdentityCardView
      displayName={activeScope.personName ?? 'Owner'}
      handle={activeScope.scopeId ?? 'owner'}
      role="Owner · Earthly Being Identity"
      workspaces={1}
      companies={0}
      profiles={1}
      projectCards={0}
      onOpenCosmosAgent={() => {}}
    />
  ) : null;

  const workspaceCard = activeScope.level === 'L9' ? (
    <WorkspaceLevelCardView
      label={activeScope.label}
      profileCount={1}
      projectCardCount={0}
      onAddLoginAccount={() => {}}
      onNewCard={onSelect}
    />
  ) : null;

  const projectCard = activeScope.level === 'L10' ? (
    <ProjectCardView label={activeScope.label} />
  ) : null;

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
        {voidCard ?? cosmosCard ?? planetCard ?? placeCard ?? identityCard ?? workspaceCard ?? projectCard ?? (
          <>
            <button type="button" className="cosmos-card-select" onClick={onSelect}>
              Open card
            </button>
            <div className="cosmos-card-content">
              {card.mode === 'Normal' && <p className="cosmos-muted">Conversation and task output.</p>}
              {card.mode === 'Code' && <p className="cosmos-muted">Code-focused workspace context.</p>}
              {card.mode === 'System' && <p className="cosmos-muted">System diagnostics and runtime controls.</p>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}