import React from 'react';
import type { WorkspaceMode, WorkspaceState } from './workspaceStore.ts';

interface Props {
  state: WorkspaceState;
  onSelectCard: (id: string) => void;
  onSetMode: (id: string, mode: WorkspaceMode) => void;
  onToggleSplit: () => void;
  onOpenPalette: () => void;
}

const MODES: WorkspaceMode[] = ['Normal', 'Code', 'System'];

export function WorkspacePanel(props: Props): React.JSX.Element {
  const { state, onSelectCard, onSetMode, onToggleSplit, onOpenPalette } = props;
  const active = state.cards.find((c) => c.id === state.activeCardId) ?? state.cards[0];
  const secondary = state.cards.find((c) => c.id !== active.id) ?? state.cards[0];
  const cards = state.split ? [active, secondary] : [active];

  return (
    <section className="cosmos-card cosmos-stack" aria-label="Workspace cards">
      <div className="cosmos-row">
        <div>
          <h2>Workspace</h2>
          <p className="cosmos-muted">Per-card mode switcher and split layout.</p>
        </div>
        <div className="cosmos-nav">
          <button type="button" className="cosmos-btn-secondary" onClick={onOpenPalette}>Command palette</button>
          <button type="button" className="cosmos-btn-secondary" onClick={onToggleSplit}>
            {state.split ? 'Single pane' : 'Split pane'}
          </button>
        </div>
      </div>
      <div className={state.split ? 'cosmos-grid-2' : 'cosmos-stack'}>
        {cards.map((card) => (
          <article key={card.id} className="cosmos-card cosmos-stack" aria-label={`Card ${card.title}`}>
            <div className="cosmos-row">
              <button type="button" className="cosmos-nav-btn" aria-current={card.id === active.id ? 'page' : undefined} onClick={() => onSelectCard(card.id)}>
                {card.title}
              </button>
              <span className="cosmos-badge">Mode: {card.mode}</span>
            </div>
            <label className="cosmos-muted">
              Workspace mode
              <select className="cosmos-select" value={card.mode} onChange={(e) => onSetMode(card.id, e.target.value as WorkspaceMode)}>
                {MODES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <div className="cosmos-card">
              <strong>{card.mode} view</strong>
              <p className="cosmos-muted">
                {card.mode === 'Normal' && 'Conversation and task output for this card.'}
                {card.mode === 'Code' && 'Code-focused workspace with guarded tooling context.'}
                {card.mode === 'System' && 'System diagnostics and runtime controls.'}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
