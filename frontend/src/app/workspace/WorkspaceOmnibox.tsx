import React from 'react';

interface WorkspaceOmniboxProps {
  activeTitle: string;
  split: boolean;
  onToggleSplit: () => void;
  onCreateCard: () => void;
}

export function WorkspaceOmnibox({
  activeTitle,
  split,
  onToggleSplit,
  onCreateCard,
}: WorkspaceOmniboxProps): JSX.Element {
  return (
    <div className="cosmos-omnibox-bar" aria-label="Card omnibox" data-testid="workspace-omnibox">
      <span className="cosmos-omnibox-path">cosmos://L8/home · {activeTitle}</span>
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