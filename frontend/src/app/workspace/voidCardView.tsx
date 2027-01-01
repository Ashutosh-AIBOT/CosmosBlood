import React from 'react';

interface VoidCardViewProps {
  activeVoid: 'v1' | 'v2' | 'v3';
  onOpenVoidAI: () => void;
}

const VOID_INSTANCES = [
  { id: 'v1', label: 'Void 01', status: 'active' },
  { id: 'v2', label: 'Void 02', status: 'coming_soon' },
  { id: 'v3', label: 'Void 03', status: 'coming_soon' },
];

export function VoidCardView({ activeVoid, onOpenVoidAI }: VoidCardViewProps): JSX.Element {
  const statusPill = activeVoid === 'v1' ? (
    <span className="cosmos-void-status cosmos-void-status-active">All good — 0 new findings</span>
  ) : (
    <span className="cosmos-void-status cosmos-void-status-soon">Coming soon</span>
  );

  return (
    <section className="cosmos-void-card" aria-label="The Void (L1)">
      <div className="cosmos-void-header">
        <h2 className="cosmos-void-title">The Void</h2>
        <span className="cosmos-void-badge">L1</span>
      </div>
      <div className="cosmos-void-status-bar">{statusPill}</div>
      <button type="button" className="cosmos-void-open-ai" onClick={onOpenVoidAI}>
        Open Void AI
      </button>
      <div className="cosmos-void-instances">
        {VOID_INSTANCES.map((instance) => (
          <button
            key={instance.id}
            type="button"
            className={`cosmos-void-instance ${instance.id === activeVoid ? 'active' : ''} ${instance.status === 'coming_soon' ? 'soon' : ''}`}
            disabled={instance.status === 'coming_soon'}
          >
            {instance.label}
          </button>
        ))}
      </div>
    </section>
  );
}