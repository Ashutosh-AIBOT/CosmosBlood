import React from 'react';
import type { CardState, WorkspaceMode, WorkspaceState } from './workspaceStore.ts';
import { WorkspaceLeftRail } from './WorkspaceLeftRail.tsx';
import { WorkspaceOmnibox } from './WorkspaceOmnibox.tsx';
import { CardPaneHost } from './CardPaneHost.tsx';
import './workspace-layout.css';
import './workspace-card.css';

interface WorkspaceModeViewProps {
  state: WorkspaceState;
  activeScope: { level: string; label: string; scopeId: string | null; entityId: string | null; personName?: string };
  creatorUnlocked: boolean;
  onSelectScope: (key: string) => void;
  onSelectCard: (id: string) => void;
  onSetMode: (id: string, mode: WorkspaceMode) => void;
  onToggleSplit: () => void;
  onCreateCard: (title: string) => void;
  onDeleteCard: (id: string) => void;
}

export function WorkspaceModeView({
  state,
  activeScope,
  creatorUnlocked,
  onSelectScope,
  onSelectCard,
  onSetMode,
  onToggleSplit,
  onCreateCard,
  onDeleteCard,
}: WorkspaceModeViewProps): JSX.Element {
  const active = state.cards.find((c) => c.id === state.activeCardId) ?? state.cards[0];
  const secondary = state.split ? state.cards.find((c) => c.id !== state.activeCardId) : null;
  const panes = state.split ? [active, secondary].filter(Boolean) : [active].filter(Boolean);

  return (
    <section className="cosmos-workspace-mode" aria-label="Workspace mode">
      <WorkspaceLeftRail
        activeScope={activeScope}
        creatorUnlocked={creatorUnlocked}
        onSelectScope={onSelectScope}
        cards={state.cards}
        activeCardId={state.activeCardId}
        onSelectCard={onSelectCard}
        onCreateCard={onCreateCard}
        onDeleteCard={onDeleteCard}
      />
      <div className="cosmos-workspace-body">
        <WorkspaceOmnibox
          activeScope={activeScope}
          activeTitle={active?.title ?? ''}
          split={state.split}
          onToggleSplit={onToggleSplit}
          onCreateCard={() => onCreateCard('New card')}
        />
        <div className={`cosmos-card-pane${state.split ? ' cosmos-card-pane-split' : ''}`}>
          {panes.map((card) => (
            <CardPaneHost
              key={card.id}
              card={card}
              active={card.id === state.activeCardId}
              activeScope={activeScope}
              creatorUnlocked={creatorUnlocked}
              onSelect={() => onSelectCard(card.id)}
              onSetMode={(mode) => onSetMode(card.id, mode)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}