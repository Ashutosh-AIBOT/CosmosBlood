import React, { useMemo, useRef, useState } from 'react';
import type { AgentThread } from '../agentClient.ts';
import './sidebar.css';

export interface AgentThreadSidebarProps {
  displayTitle: string;
  scopeLevel: string;
  threads: AgentThread[];
  activeThreadId: string | null;
  pinnedIds: Set<string>;
  search: string;
  accountLabel: string;
  pendingApprovals: number;
  onSearchChange: (val: string) => void;
  onNewThread: () => void;
  onSelectThread: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onOpenSettings?: () => void;
  onCollapse: () => void;
}

export function AgentThreadSidebar({
  displayTitle,
  scopeLevel,
  threads,
  activeThreadId,
  pinnedIds,
  search,
  accountLabel,
  pendingApprovals,
  onSearchChange,
  onNewThread,
  onSelectThread,
  onTogglePin,
  onDeleteThread,
  onOpenSettings,
  onCollapse,
}: AgentThreadSidebarProps): React.JSX.Element {
  const [openGroups, setOpenGroups] = useState({ pinned: true, projects: true });
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? threads.filter((t) => t.title.toLowerCase().includes(q)) : threads;
  }, [threads, search]);

  const pinned = useMemo(() => filtered.filter((t) => pinnedIds.has(t.id)), [filtered, pinnedIds]);
  const projects = useMemo(() => filtered.filter((t) => !pinnedIds.has(t.id)), [filtered, pinnedIds]);

  const toggleGroup = (key: 'pinned' | 'projects') =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const renderGroup = (
    key: 'pinned' | 'projects',
    label: string,
    items: AgentThread[],
    emptyHint?: string,
  ) => (
    <div className="cosmos-aw-group">
      <button
        type="button"
        className="cosmos-aw-group-head"
        onClick={() => toggleGroup(key)}
        aria-expanded={openGroups[key]}
      >
        <span className="cosmos-aw-group-title">
          <span aria-hidden="true">{openGroups[key] ? '▾' : '▸'}</span>
          {label}
        </span>
        <span className="cosmos-aw-count">{items.length}</span>
      </button>
      {openGroups[key] && (
        <div className="cosmos-aw-thread-list">
          {items.map((t) => {
            const isPinned = pinnedIds.has(t.id);
            const isActive = t.id === activeThreadId;
            return (
              <div key={t.id} className={`cosmos-aw-thread-row${isActive ? ' is-active' : ''}`}>
                <button
                  type="button"
                  className="cosmos-aw-thread-btn"
                  onClick={() => onSelectThread(t.id)}
                  title={t.title}
                >
                  <span className="cosmos-aw-thread-title">{t.title}</span>
                </button>
                <div className="cosmos-aw-thread-ops">
                  <button
                    type="button"
                    className={`cosmos-aw-mini-op${isPinned ? ' is-pinned' : ''}`}
                    onClick={() => onTogglePin(t.id)}
                    title={isPinned ? 'Unpin thread' : 'Pin thread'}
                    aria-label={isPinned ? 'Unpin thread' : 'Pin thread'}
                  >
                    {isPinned ? '★' : '☆'}
                  </button>
                  <button
                    type="button"
                    className="cosmos-aw-mini-op is-del"
                    onClick={() => onDeleteThread(t.id)}
                    title="Delete thread"
                    aria-label="Delete thread"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
          {items.length === 0 && emptyHint && (
            <p className="cosmos-aw-muted cosmos-aw-empty-hint">{emptyHint}</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <aside className="cosmos-aw-sidebar" aria-label="Agent threads sidebar">
      <div className="cosmos-aw-pane-head">
        <span className="cosmos-aw-sidebar-brand">{displayTitle}</span>
        <button
          type="button"
          className="cosmos-aw-icon-btn"
          onClick={onCollapse}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          ◀
        </button>
      </div>

      <nav className="cosmos-aw-nav-list" aria-label="Workspace navigation">
        <button type="button" className="cosmos-aw-nav-btn is-primary" onClick={onNewThread}>
          <span>+ New chat</span>
        </button>
        <button
          type="button"
          className="cosmos-aw-nav-btn"
          onClick={() => {
            setSearchFocused(true);
            requestAnimationFrame(() => searchInputRef.current?.focus());
          }}
        >
          <span>Search</span>
          <span className="cosmos-aw-nav-meta">Ctrl K</span>
        </button>
        <button type="button" className="cosmos-aw-nav-btn" onClick={onNewThread}>
          <span>Now</span>
          <span className="cosmos-aw-nav-meta">{scopeLevel}</span>
        </button>
      </nav>

      {(searchFocused || search.length > 0) && (
        <input
          ref={searchInputRef}
          className="cosmos-aw-search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onBlur={() => { if (!search.trim()) setSearchFocused(false); }}
          placeholder="Search threads…"
          aria-label="Search threads"
        />
      )}

      <div className="cosmos-aw-host-chip" aria-label="Execution host">
        <span className="cosmos-aw-dot is-ready" aria-hidden="true" />
        <span>This computer</span>
      </div>

      <div className="cosmos-aw-groups-scroll">
        {pinned.length > 0 && renderGroup('pinned', 'Pinned', pinned)}
        {renderGroup('projects', 'Projects', projects, `No chats in ${scopeLevel} yet.`)}
      </div>

      <footer className="cosmos-aw-sidebar-foot">
        <div className="cosmos-aw-acct-pill">
          <span className="cosmos-aw-acct-avatar" aria-hidden="true">
            {accountLabel.slice(0, 1).toUpperCase()}
          </span>
          <span className="cosmos-aw-acct-name">{accountLabel}</span>
          {pendingApprovals > 0 && (
            <span
              className="cosmos-aw-approval-badge"
              title={`${pendingApprovals} pending MCP approval(s)`}
            >
              {pendingApprovals}
            </span>
          )}
        </div>
        {onOpenSettings && (
          <button
            type="button"
            className="cosmos-aw-settings-btn"
            onClick={onOpenSettings}
            title="Settings"
            aria-label="Open Settings"
          >
            Settings
          </button>
        )}
      </footer>
    </aside>
  );
}
