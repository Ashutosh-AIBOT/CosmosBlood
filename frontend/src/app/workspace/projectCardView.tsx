import React from 'react';

interface ProjectCardViewProps {
  label: string;
}

export function ProjectCardView({ label }: ProjectCardViewProps): JSX.Element {
  return (
    <section className="cosmos-project-card" aria-label={`${label} (L10)`}>
      <div className="cosmos-project-header">
        <span className="cosmos-project-icon">◫</span>
        <h2 className="cosmos-project-title">{label}</h2>
        <span className="cosmos-project-badge">L10</span>
      </div>
      <div className="cosmos-project-tabs">
        <button type="button" className="cosmos-project-tab active">Dashboard</button>
        <button type="button" className="cosmos-project-tab">About</button>
        <button type="button" className="cosmos-project-tab">Knowledge</button>
        <button type="button" className="cosmos-project-tab">Permissions</button>
        <button type="button" className="cosmos-project-tab">Logs</button>
      </div>
      <div className="cosmos-project-content">
        <p className="cosmos-project-welcome">Welcome to {label}. Select a tab to begin.</p>
      </div>
    </section>
  );
}