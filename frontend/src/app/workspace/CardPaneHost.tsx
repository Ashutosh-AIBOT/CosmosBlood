import React from 'react';
import type { CardState, WorkspaceMode } from './workspaceStore.ts';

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
        <button type="button" className="cosmos-card-select" onClick={onSelect}>
          Open card
        </button>
        <div className="cosmos-card-content">
          {card.mode === 'Normal' && <p className="cosmos-muted">Conversation and task output.</p>}
          {card.mode === 'Code' && <p className="cosmos-muted">Code-focused workspace context.</p>}
          {card.mode === 'System' && <p className="cosmos-muted">System diagnostics and runtime controls.</p>}
        </div>
      </div>
    </section>
  );
}