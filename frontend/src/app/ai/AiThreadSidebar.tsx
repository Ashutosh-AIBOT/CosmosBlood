import React from 'react';

interface AiThreadSidebarProps {
  open: boolean;
  onToggle: () => void;
  onNewThread: () => void;
}

export function AiThreadSidebar({ open, onToggle, onNewThread }: AiThreadSidebarProps): JSX.Element {
  return (
    <nav className={`cosmos-ai-sidebar ${open ? '' : 'cosmos-ai-sidebar-collapsed'}`} aria-label="AI threads">
      <button
        type="button"
        className="cosmos-ai-sidebar-toggle"
        onClick={onToggle}
        aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        {open ? '◀' : '▶'}
      </button>
      <div className="cosmos-ai-nav">
        <h2>Threads</h2>
        <button type="button" className="cosmos-ai-btn-primary" onClick={onNewThread}>
          + New thread
        </button>
        <div className="cosmos-ai-search">
          <input type="text" placeholder="Search threads…" className="cosmos-ai-input" autoComplete="off" />
        </div>
        <h3 className="cosmos-ai-subhead">Pinned</h3>
        <ul className="cosmos-ai-list">
          <li>Project: CosmosBlood auth</li>
          <li>Project: Settings hub</li>
        </ul>
        <h3 className="cosmos-ai-subhead">All threads</h3>
        <ul className="cosmos-ai-list">
          <li>Session 001 — Register flow</li>
          <li>Session 002 — OAuth setup</li>
        </ul>
      </div>
    </nav>
  );
}