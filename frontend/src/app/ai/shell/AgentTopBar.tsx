import React from 'react';

export interface AgentTopBarProps {
  scopeLevel: string;
  cardId: string;
  threadTitle: string;
  installedCount: number;
  totalClis: number;
  worldEpoch: number;
  sidebarOpen: boolean;
  toolsOpen: boolean;
  hasActiveThread: boolean;
  onToggleSidebar: () => void;
  onToggleTools: () => void;
  onForkThread: () => void;
  onRenameThread: () => void;
  onSaveThread: () => void;
  onOpenReview: () => void;
}

export function AgentTopBar({
  scopeLevel,
  cardId,
  threadTitle,
  installedCount,
  totalClis,
  worldEpoch,
  sidebarOpen,
  toolsOpen,
  hasActiveThread,
  onToggleSidebar,
  onToggleTools,
  onForkThread,
  onRenameThread,
  onSaveThread,
  onOpenReview,
}: AgentTopBarProps): React.JSX.Element {
  return (
    <header className="cosmos-aw-topbar">
      <div className="cosmos-aw-topbar-left">
        {!sidebarOpen && (
          <button
            type="button"
            className="cosmos-aw-tool-btn"
            onClick={onToggleSidebar}
            title="Show sidebar"
            aria-label="Show sidebar"
          >
            ☰
          </button>
        )}
        <nav className="cosmos-aw-breadcrumb" aria-label="Agent thread breadcrumb">
          <span className="cosmos-aw-scope-pill">{scopeLevel} · {cardId}</span>
          <span className="cosmos-aw-crumb-sep" aria-hidden="true">›</span>
          <span className="cosmos-aw-crumb-title" title={threadTitle}>
            {threadTitle || 'New chat'}
          </span>
        </nav>
      </div>

      <div className="cosmos-aw-topbar-right">
        <span className="cosmos-aw-ready-pill" title="Detected local CLI readiness and world epoch">
          <span className={`cosmos-aw-dot${installedCount > 0 ? ' is-ready' : ''}`} />
          {installedCount}/{totalClis} CLIs · e{worldEpoch}
        </span>

        <div className="cosmos-aw-topbar-actions">
          <button
            type="button"
            className="cosmos-aw-tool-btn"
            onClick={onForkThread}
            disabled={!hasActiveThread}
            title="Fork thread"
          >
            Fork
          </button>
          <button
            type="button"
            className="cosmos-aw-tool-btn"
            onClick={onRenameThread}
            disabled={!hasActiveThread}
            title="Rename thread"
          >
            Rename
          </button>
          <button
            type="button"
            className="cosmos-aw-tool-btn"
            onClick={onSaveThread}
            disabled={!hasActiveThread}
            title="Copy transcript"
          >
            Save
          </button>
          <button
            type="button"
            className="cosmos-aw-tool-btn"
            onClick={onOpenReview}
            title="Open Review tool (Ctrl+Shift+D)"
          >
            Diffs
          </button>
          <button
            type="button"
            className={`cosmos-aw-tool-btn${toolsOpen ? ' is-active' : ''}`}
            onClick={onToggleTools}
            title={toolsOpen ? 'Hide tools panel' : 'Show tools panel'}
            aria-label={toolsOpen ? 'Hide tools panel' : 'Show tools panel'}
          >
            {toolsOpen ? '◧' : '◨'}
          </button>
        </div>
      </div>
    </header>
  );
}
