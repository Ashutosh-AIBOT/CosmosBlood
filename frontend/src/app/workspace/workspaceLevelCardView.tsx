import React from 'react';

interface WorkspaceLevelCardViewProps {
  label: string;
  profileCount: number;
  projectCardCount: number;
  onAddLoginAccount: () => void;
  onNewCard: () => void;
}

export function WorkspaceLevelCardView({
  label,
  profileCount,
  projectCardCount,
  onAddLoginAccount,
  onNewCard,
}: WorkspaceLevelCardViewProps): JSX.Element {
  return (
    <section className="cosmos-workspace-level-card" aria-label={`${label} (L9)`}>
      <div className="cosmos-workspace-level-header">
        <span className="cosmos-workspace-level-icon">▣</span>
        <h2 className="cosmos-workspace-level-title">{label}</h2>
        <span className="cosmos-workspace-level-badge">L9</span>
      </div>
      <div className="cosmos-workspace-level-kpis">
        <span className="cosmos-workspace-level-kpi">
          <span className="cosmos-workspace-level-kpi-value">{profileCount}</span>
          <span className="cosmos-workspace-level-kpi-label">Profiles</span>
        </span>
        <span className="cosmos-workspace-level-kpi">
          <span className="cosmos-workspace-level-kpi-value">{projectCardCount}</span>
          <span className="cosmos-workspace-level-kpi-label">Project Cards</span>
        </span>
        <span className="cosmos-workspace-level-kpi">
          <span className="cosmos-workspace-level-kpi-value">All good</span>
          <span className="cosmos-workspace-level-kpi-label">Status</span>
        </span>
      </div>
      <div className="cosmos-workspace-level-actions">
        <button type="button" className="cosmos-workspace-level-action primary" onClick={onAddLoginAccount}>
          <span className="cosmos-workspace-level-action-icon">+</span>
          <span className="cosmos-workspace-level-action-label">Add / Login Account</span>
        </button>
        <button type="button" className="cosmos-workspace-level-action" onClick={onNewCard}>
          <span className="cosmos-workspace-level-action-icon">▦</span>
          <span className="cosmos-workspace-level-action-label">+ New Card</span>
        </button>
      </div>
      <div className="cosmos-workspace-level-projects">
        <h3 className="cosmos-workspace-level-section-title">Project Cards (L10)</h3>
        <div className="cosmos-workspace-level-project-grid">
          {projectCardCount > 0 ? (
            Array.from({ length: projectCardCount }, (_, i) => (
              <button
                key={`project-${i}`}
                type="button"
                className="cosmos-workspace-level-project"
              >
                <span className="cosmos-workspace-level-project-icon">◫</span>
                <span className="cosmos-workspace-level-project-label">Project {i + 1}</span>
              </button>
            ))
          ) : (
            <div className="cosmos-workspace-level-empty">No project cards yet. Create your first card.</div>
          )}
        </div>
      </div>
    </section>
  );
}