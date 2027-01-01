import React, { useState } from 'react';
import type { CardState, WorkspaceMode, WorkspaceState } from './workspaceStore.ts';
import { CardPaneHost } from './CardPaneHost.tsx';
import { WorkspaceOmnibox } from './WorkspaceOmnibox.tsx';
import { CardFrameShell } from '../frame/CardFrameShell.tsx';
import { CreateCardModal } from './CreateCardModal.tsx';
import { DeleteCardModal } from './DeleteCardModal.tsx';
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
  accountKey?: string;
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
  accountKey,
}: WorkspaceModeViewProps): React.JSX.Element {
  const [createCardOpen, setCreateCardOpen] = useState(false);
  const [deleteCardOpen, setDeleteCardOpen] = useState(false);
  const [deleteCardTitle, setDeleteCardTitle] = useState('');

  const active = state.cards.find((c) => c.id === state.activeCardId) ?? state.cards[0];
  const secondary = state.split ? state.cards.find((c) => c.id !== state.activeCardId) : null;
  const panes = (state.split ? [active, secondary] : [active]).filter((c): c is CardState => Boolean(c));

  const scopeChildren = state.cards.map((c) => ({ id: c.id, label: c.title }));

  const handleOpenCreate = () => setCreateCardOpen(true);
  const handleCreateSubmit = (title: string) => {
    onCreateCard(title);
    setCreateCardOpen(false);
  };
  const handleOpenDelete = (id: string) => {
    const card = state.cards.find((c) => c.id === id);
    setDeleteCardTitle(card?.title ?? '');
    setDeleteCardOpen(true);
  };
  const handleConfirmDelete = () => {
    onDeleteCard(deleteCardTitle ? state.cards.find((c) => c.title === deleteCardTitle)?.id ?? '' : '');
    setDeleteCardOpen(false);
    setDeleteCardTitle('');
  };

  return (
    <CardFrameShell
      level={activeScope.level}
      label={activeScope.label}
      personName={activeScope.personName}
      creatorUnlocked={creatorUnlocked}
      scopeChildren={scopeChildren}
      cardTitle={active?.title}
      mcpStatus={{ mode: 'review', pendingApprovals: 0, connectedClients: 0 }}
      onSelectScope={onSelectScope}
      accountKey={accountKey}
      clis={[]}
      mcp={{ mode: 'review', connected_clients: 0, pending_approvals: 0 }}
      worldEpoch={1}
    >
      <div className="cosmos-workspace-body">
        <WorkspaceOmnibox
          activeScope={activeScope}
          activeTitle={active?.title ?? ''}
          cards={state.cards}
          activeCardId={state.activeCardId}
          split={state.split}
          onToggleSplit={onToggleSplit}
          onOpenCreateModal={handleOpenCreate}
          onSelectCard={onSelectCard}
          onDeleteCard={handleOpenDelete}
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
              onSelectScope={onSelectScope}
              accountKey={accountKey}
            />
          ))}
        </div>
      </div>

      <CreateCardModal
        open={createCardOpen}
        onClose={() => setCreateCardOpen(false)}
        onCreate={handleCreateSubmit}
      />
      <DeleteCardModal
        open={deleteCardOpen}
        cardTitle={deleteCardTitle}
        onClose={() => setDeleteCardOpen(false)}
        onDelete={handleConfirmDelete}
      />
    </CardFrameShell>
  );
}
