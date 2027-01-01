import React, { useState } from 'react';

export type ProjectCardTab = 'dashboard' | 'about' | 'knowledge' | 'permissions' | 'logs';

export interface ProjectCardViewProps {
  id: string;
  label: string;
  workspaceLabel?: string;
  onBackToWorkspace?: () => void;
}

const TABS: readonly { id: ProjectCardTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'about', label: 'About' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'logs', label: 'Logs' },
];

/**
 * Dedicated interactive L10 Project Card shell.
 * Opens only when selected from the scope dropdown or an L9 Workspace card.
 */
export function ProjectCardView({
  id,
  label,
  workspaceLabel = 'Workspace',
  onBackToWorkspace,
}: ProjectCardViewProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<ProjectCardTab>('dashboard');

  return (
    <section className="cosmos-scard" aria-label={`${label} (L10)`} data-testid={`project-card-${id}`}>
      <header className="cosmos-scard-head">
        <span className="cosmos-scard-icon" aria-hidden="true">◫</span>
        <div className="cosmos-scard-heading">
          <h2 className="cosmos-scard-title">{label}</h2>
          <p className="cosmos-scard-subtitle">L10 Project Card · {workspaceLabel}</p>
        </div>
        {onBackToWorkspace && (
          <button type="button" className="cosmos-scard-btn" onClick={onBackToWorkspace}>
            ← {workspaceLabel}
          </button>
        )}
        <span className="cosmos-scard-badge">L10</span>
      </header>

      <div className="cosmos-scard-tabs" role="tablist" aria-label="Project card tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`cosmos-scard-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            data-testid={`project-tab-${tab.id}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="cosmos-scard-section" role="tabpanel">
        {activeTab === 'dashboard' && (
          <p className="cosmos-scard-empty">Active project dashboard for {label}. Specialized coding/freelancer modules remain deferred.</p>
        )}
        {activeTab === 'about' && (
          <p className="cosmos-scard-empty">Project ID: {id} · Scoped under {workspaceLabel} (L9).</p>
        )}
        {activeTab === 'knowledge' && (
          <p className="cosmos-scard-empty">Scoped project knowledge base — no documents indexed yet.</p>
        )}
        {activeTab === 'permissions' && (
          <p className="cosmos-scard-empty">Scoped access grants inherited from {workspaceLabel} (L9).</p>
        )}
        {activeTab === 'logs' && (
          <p className="cosmos-scard-empty">No recent activity logs recorded for {label}.</p>
        )}
      </div>
    </section>
  );
}
