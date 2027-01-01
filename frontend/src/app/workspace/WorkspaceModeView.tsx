import React from 'react';
import type { CardState, WorkspaceMode, WorkspaceState } from './workspaceStore.ts';
import { WorkspaceLeftRail } from './WorkspaceLeftRail.tsx';
import { WorkspaceOmnibox } from './WorkspaceOmnibox.tsx';
import { CardPaneHost } from './CardPaneHost.tsx';

interface WorkspaceModeViewProps {
  state: WorkspaceState;
  onSelectCard: (id: string) => void;
  onSetMode: (id: string, mode: WorkspaceMode) => void;
  onToggleSplit: () => void;
  onCreateCard: (title: string) => void;
  onDeleteCard: (id: string) => void;
}

export function WorkspaceModeView({
  state,
  onSelectCard,
  onSetMode,
  onToggleSplit,
  onCreateCard,
  onDeleteCard,
}: WorkspaceModeViewProps): JSX.Element {
  const cards = state.split ? state.cards.slice(0, 2) : [state.cards.find((c) => c.id === state.activeCardId)].filter(Boolean) as CardState[];
  const secondary = state.split ? state.cards.find((c) => c.id !== state.activeCardId) ?? state.cards[0] : null;

  return (
    <section className="cosmos-workspace-mode" aria-label="Workspace mode">
      <WorkspaceLeftRail
        cards={state.cards}
        activeCardId={state.activeCardId}
        onSelectCard={onSelectCard}
        onCreateCard={onCreateCard}
        onDeleteCard={onDeleteCard}
      />
      <div className="cosmos-workspace-body">
        <WorkspaceOmnibox
          activeTitle={cards[0]?.title ?? ''}
          split={state.split}
          onToggleSplit={onToggleSplit}
          onCreateCard={() => onCreateCard('New card')}
        />
        <div className="cosmos-card-pane">
          {cards.map((card) => (
            <CardPaneHost
              key={card.id}
              card={card}
              active={card.id === state.activeCardId}
              onSelect={() => onSelectCard(card.id)}
              onSetMode={(mode) => onSetMode(card.id, mode)}
            />
          ))}
          {secondary && (
            <CardPaneHost
              key={`${secondary.id}-secondary`}
              card={secondary}
              active={false}
              onSelect={() => onSelectCard(secondary.id)}
              onSetMode={(mode) => onSetMode(secondary.id, mode)}
            />
          )}
        </div>
      </div>
    </section>
  );
}