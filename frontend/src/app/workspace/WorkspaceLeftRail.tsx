import React, { useState } from 'react';
import type { CardState } from './workspaceStore.ts';

interface WorkspaceLeftRailProps {
  cards: CardState[];
  activeCardId: string;
  onSelectCard: (id: string) => void;
  onCreateCard: (title: string) => void;
  onDeleteCard: (id: string) => void;
}

const LEVEL_NODES = [
  { key: 'user', label: 'User (Earthly Identity) · L8', level: 'L8', pinned: true },
  { key: 'scope:L9', label: 'Company (L9)', level: 'L9', pinned: false },
];

export function WorkspaceLeftRail({
  cards,
  activeCardId,
  onSelectCard,
  onCreateCard,
  onDeleteCard,
}: WorkspaceLeftRailProps): JSX.Element {
  const [collapsed, setCollapsed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const id = `card-${Date.now()}`;
    onCreateCard(newTitle.trim());
    setCreating(false);
    setNewTitle('');
  };

  return (
    <aside
      className={`cosmos-left-rail ${collapsed ? 'cosmos-left-rail-collapsed' : ''}`}
      data-testid="workspace-left-rail"
    >
      <button
        type="button"
        className="cosmos-rail-toggle"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? 'Expand rail' : 'Collapse rail'}
        data-testid="workspace-rail-toggle"
      >
        {collapsed ? '▶' : '◀'}
      </button>
      {!collapsed && (
        <nav className="cosmos-rail-nav">
          <div className="cosmos-rail-section">
            <span className="cosmos-rail-label">Scope</span>
            {LEVEL_NODES.map((node) => (
              <button
                key={node.key}
                type="button"
                className="cosmos-rail-node"
                onClick={() => {}}
                title={`${node.label} · ${node.level}`}
              >
                {node.label}
              </button>
            ))}
          </div>
          <div className="cosmos-rail-section">
            <span className="cosmos-rail-label">Cards</span>
            <button
              type="button"
              className="cosmos-rail-btn cosmos-rail-btn-primary"
              onClick={() => setCreating(true)}
              data-testid="workspace-new-card"
            >
              + New Card
            </button>
            {creating && (
              <form className="cosmos-rail-create-form" onSubmit={handleCreate}>
                <input
                  className="cosmos-rail-input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Card title"
                  autoFocus
                />
              </form>
            )}
            <ul className="cosmos-rail-card-list">
              {cards.map((card) => (
                <li key={card.id} className="cosmos-rail-card-item">
                  <button
                    type="button"
                    className={`cosmos-rail-card-btn${card.id === activeCardId ? ' cosmos-rail-card-active' : ''}`}
                    onClick={() => onSelectCard(card.id)}
                  >
                    {card.title}
                  </button>
                  <button
                    type="button"
                    className="cosmos-rail-card-delete"
                    onClick={(e) => { e.stopPropagation(); onDeleteCard(card.id); }}
                    aria-label={`Delete ${card.title}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
              {cards.length === 0 && (
                <li className="cosmos-rail-empty">No cards</li>
              )}
            </ul>
          </div>
        </nav>
      )}
    </aside>
  );
}