import React, { useState } from 'react';

interface LevelSidebarProps {
  level: string;
  label: string;
  personName?: string;
  creatorUnlocked: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectItem: (group: string, item: string) => void;
  activeItem?: { group: string; item: string };
  scopeChildren?: { id: string; label: string }[];
}

const START_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '◉' },
  { id: 'about', label: 'About', icon: '▤' },
  { id: 'knowledge', label: 'Knowledge', icon: '▥' },
  { id: 'permissions', label: 'Permissions', icon: '⚿' },
  { id: 'schedules', label: 'Schedules & checks', icon: '◷' },
];

const SMART_AI_ITEMS = [
  { id: 'cosmos-agent', label: 'Cosmos Agent', icon: '◎' },
  { id: 'hermes', label: 'Hermes', icon: '◈' },
  { id: 'paperclip', label: 'Paperclip', icon: '◫' },
  { id: 'openclaw', label: 'OpenClaw', icon: '◬' },
];

const LOGS_ITEMS = [
  { id: 'card-logs', label: 'Card logs', icon: '≡' },
  { id: 'today-analysis', label: 'Today analysis', icon: '↗' },
  { id: 'history', label: 'History', icon: '↺' },
];

interface NavItem {
  id: string;
  label: string;
  icon: string;
}

export function LevelSidebar({
  level,
  label,
  personName,
  creatorUnlocked,
  collapsed,
  onToggleCollapse,
  onSelectItem,
  activeItem,
  scopeChildren,
}: LevelSidebarProps): React.JSX.Element {
  const [sectionsOpen, setSectionsOpen] = useState<Record<'start' | 'smartAi' | 'ourScope' | 'logs', boolean>>({
    start: true,
    smartAi: true,
    ourScope: true,
    logs: true,
  });

  const toggleSection = (section: 'start' | 'smartAi' | 'ourScope' | 'logs') => {
    setSectionsOpen((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const isActive = (group: string, item: string) =>
    activeItem?.group === group && activeItem?.item === item;

  const scopeNodes: NavItem[] = scopeChildren?.map((c) => ({ id: c.id, label: c.label, icon: '▦' })) ?? [];

  const headerIdentity = collapsed ? (
    <span className="cosmos-level-sidebar-icon">{level === 'Absolute' ? '◐' : level === 'L1' ? '∅' : '●'}</span>
  ) : (
    <>
      <span>{level === 'Absolute' ? 'Absolute' : `L${level.slice(1)}`}</span>
      <span className="cosmos-level-sidebar-divider">·</span>
      <span>{creatorUnlocked && !['Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'].includes(level)
        ? personName ?? 'Owner'
        : label}</span>
    </>
  );

  return (
    <aside
      className={`cosmos-level-sidebar ${collapsed ? 'collapsed' : ''}`}
      data-testid="level-sidebar"
    >
      <header className="cosmos-level-sidebar-header">
        {!collapsed && <div className="cosmos-level-sidebar-title">{headerIdentity}</div>}
        <button
          type="button"
          className="cosmos-level-sidebar-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
        >
          {collapsed ? '◧' : '◧'}
        </button>
      </header>

      <nav className="cosmos-level-sidebar-nav">
        {collapsed ? (
          <div className="cosmos-level-sidebar-collapsed-content">
            <button
              type="button"
              className="cosmos-level-sidebar-collapsed-btn"
              title="Cards / Scope"
              onClick={() => onSelectItem('start', 'dashboard')}
            >
              ◉
            </button>
            <button
              type="button"
              className="cosmos-level-sidebar-collapsed-btn"
              title="Cosmos Agent"
              onClick={() => onSelectItem('smartAi', 'cosmos-agent')}
            >
              ◎
            </button>
          </div>
        ) : (
          <>
            <section className="cosmos-level-sidebar-section">
              <button
                type="button"
                className="cosmos-level-sidebar-section-header"
                onClick={() => toggleSection('start')}
              >
                START {sectionsOpen.start ? '▾' : '▸'}
              </button>
              {sectionsOpen.start && START_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cosmos-level-sidebar-row ${isActive('start', item.id) ? 'active' : ''}`}
                  onClick={() => onSelectItem('start', item.id)}
                  title={item.label}
                >
                  <span className="cosmos-level-sidebar-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </section>

            <section className="cosmos-level-sidebar-section">
              <button
                type="button"
                className="cosmos-level-sidebar-section-header"
                onClick={() => toggleSection('smartAi')}
              >
                SMART AI {sectionsOpen.smartAi ? '▾' : '▸'}
              </button>
              {sectionsOpen.smartAi && SMART_AI_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cosmos-level-sidebar-row ${isActive('smartAi', item.id) ? 'active' : ''}`}
                  onClick={() => onSelectItem('smartAi', item.id)}
                  title={item.label}
                >
                  <span className="cosmos-level-sidebar-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </section>

            <section className="cosmos-level-sidebar-section">
              <button
                type="button"
                className="cosmos-level-sidebar-section-header"
                onClick={() => toggleSection('ourScope')}
              >
                OUR SCOPE · WORKSPACES {sectionsOpen.ourScope ? '▾' : '▸'}
              </button>
              {sectionsOpen.ourScope && scopeNodes.length > 0 ? (
                scopeNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    className={`cosmos-level-sidebar-row ${isActive('ourScope', node.id) ? 'active' : ''}`}
                    onClick={() => onSelectItem('ourScope', node.id)}
                    title={node.label}
                  >
                    <span className="cosmos-level-sidebar-icon">{node.icon}</span>
                    <span>{node.label}</span>
                  </button>
                ))
              ) : (
                <div className="cosmos-level-sidebar-row" style={{ cursor: 'default', color: 'var(--muted)' }}>
                  <span className="cosmos-level-sidebar-icon">—</span>
                  <span>No workspaces</span>
                </div>
              )}
            </section>

            <section className="cosmos-level-sidebar-section">
              <button
                type="button"
                className="cosmos-level-sidebar-section-header"
                onClick={() => toggleSection('logs')}
              >
                LOGS {sectionsOpen.logs ? '▾' : '▸'}
              </button>
              {sectionsOpen.logs && LOGS_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`cosmos-level-sidebar-row ${isActive('logs', item.id) ? 'active' : ''}`}
                  onClick={() => onSelectItem('logs', item.id)}
                  title={item.label}
                >
                  <span className="cosmos-level-sidebar-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </section>
          </>
        )}
      </nav>
    </aside>
  );
}