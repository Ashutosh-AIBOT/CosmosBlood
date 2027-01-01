import React from 'react';
import type { CardState, WorkspaceMode } from './workspaceStore.ts';

interface CardPaneHostProps {
  card: CardState;
  active: boolean;
  onSelect: () => void;
  onSetMode: (mode: WorkspaceMode) => void;
}

const MODES: WorkspaceMode[] = ['Normal', 'Code', 'System'];

export function CardPaneHost({
  card,
  active,
  onSelect,
  onSetMode,
}: CardPaneHostProps): JSX.Element {
  return (
    <section
      className={`cosmos-card-pane-host ${active ? 'cosmos-card-pane-active' : ''}`}
      aria-label={`Card ${card.title}`}
      data-testid={`card-pane-${card.id}`}
    >
      <div className="cosmos-card-today-strip">
        <span className="cosmos-card-badge">L12</span>
        <span className="cosmos-card-title">{card.title}</span>
        <span className="cosmos-card-breadcrumb">cosmos://L8/home</span>
        <span className="cosmos-card-badge">MCP: ready</span>
      </div>
      <div className="cosmos-card-passport" collapsible={true}>
        <span className="cosmos-passport-label">Owner</span>
        <span className="cosmos-passport-value">Ashutosh</span>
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