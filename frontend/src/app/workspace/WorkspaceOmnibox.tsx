import React from 'react';

interface WorkspaceOmniboxProps {
  activeScope: { level: string; label: string; scopeId: string | null; entityId: string | null };
  activeTitle: string;
  split: boolean;
  onToggleSplit: () => void;
  onCreateCard: () => void;
}

export function WorkspaceOmnibox({
  activeScope,
  activeTitle,
  split,
  onToggleSplit,
  onCreateCard,
}: WorkspaceOmniboxProps): JSX.Element {
  const breadcrumb = `cosmos://${activeScope.level.toLowerCase()}/${activeScope.entityId ?? activeScope.scopeId ?? 'home'}`;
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
        <button
          type="button"
          className="cosmos-omnibox-btn cosmos-omnibox-btn-primary"
          onClick={onCreateCard}
          data-testid="workspace-create-card"
        >
          + Card
        </button>
      </div>
    </div>
  );
}