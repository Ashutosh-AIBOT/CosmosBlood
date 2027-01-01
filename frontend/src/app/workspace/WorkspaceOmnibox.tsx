import React, { useState } from 'react';

interface WorkspaceOmniboxProps {
  activeScope: { level: string; label: string; scopeId: string | null; entityId: string | null };
  activeTitle: string;
  cards: { id: string; title: string }[];
  activeCardId: string;
  split: boolean;
  onToggleSplit: () => void;
  onOpenCreateModal: () => void;
  onSelectCard: (id: string) => void;
  onDeleteCard: (id: string) => void;
}

export function WorkspaceOmnibox({
  activeScope,
  activeTitle,
  cards,
  activeCardId,
  split,
  onToggleSplit,
  onOpenCreateModal,
  onSelectCard,
  onDeleteCard,
}: WorkspaceOmniboxProps): React.JSX.Element {
  const breadcrumb = `cosmos://${activeScope.level.toLowerCase()}/${activeScope.entityId ?? activeScope.scopeId ?? 'home'}`;
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <div className="cosmos-omnibox-bar" aria-label="Card omnibox" data-testid="workspace-omnibox">
      <span className="cosmos-omnibox-path">{breadcrumb} · {activeTitle}</span>
      <div className="cosmos-omnibox-actions">
        <button
          type="button"
          className="cosmos-omnibox-btn"
          onClick={onToggleSplit}
          data-testid="workspace-toggle-split"
        >
          {split ? 'Single pane' : 'Split pane'}
        </button>

        {/* Card switcher dropdown */}
        <div className="cosmos-omnibox-dropdown" data-testid="workspace-card-dropdown">
          <button
            type="button"
            className="cosmos-omnibox-btn"
            onClick={() => setDropdownOpen((d) => !d)}
            aria-expanded={dropdownOpen}
            aria-label="Switch card"
          >
            ▾
          </button>
          {dropdownOpen && (
            <div className="cosmos-omnibox-dropdown-menu">
              {cards.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`cosmos-omnibox-dropdown-item${c.id === activeCardId ? ' is-active' : ''}`}
                  onClick={() => {
                    onSelectCard(c.id);
                    setDropdownOpen(false);
                  }}
                >
                  {c.title}
                </button>
              ))}
              <div className="cosmos-omnibox-dropdown-divider" />
              <button
                type="button"
                className="cosmos-omnibox-dropdown-item"
                onClick={() => {
                  setDropdownOpen(false);
                  onOpenCreateModal();
                }}
              >
                + New Card
              </button>
              {cards.length > 1 && (
                <button
                  type="button"
                  className="cosmos-omnibox-dropdown-item cosmos-omnibox-dropdown-item-danger"
                  onClick={() => {
                    setDropdownOpen(false);
                    onDeleteCard(activeCardId);
                  }}
                >
                  ✕ Delete Active Card
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="cosmos-omnibox-btn cosmos-omnibox-btn-primary"
          onClick={onOpenCreateModal}
          data-testid="workspace-create-card"
        >
          + Card
        </button>
      </div>
    </div>
  );
}
