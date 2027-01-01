import React, { useState } from 'react';
import { ScopeCardView } from '../../workspace/ScopeCardView.tsx';

interface StartPagesProps {
  activeItem?: string;
  level: string;
  label: string;
  personName?: string;
  creatorUnlocked: boolean;
  scopeId: string | null;
  entityId: string | null;
  worldEpoch: number;
  onSelectScope: (key: string) => void;
  onCreateCard: () => void;
  activeCardTitle?: string;
}

export function StartPages({
  activeItem = 'dashboard',
  level,
  label,
  worldEpoch,
  onSelectScope,
  onCreateCard,
}: StartPagesProps): React.JSX.Element {
  const [query, setQuery] = useState('');

  if (activeItem === 'knowledge') {
    return (
      <section className="cosmos-start-page" data-testid="start-page-knowledge">
        <div className="cosmos-page-header">
          <h2 className="cosmos-page-title">Knowledge</h2>
          <span className="cosmos-page-badge">{level}</span>
        </div>
        <div className="cosmos-page-meta">
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Scope</span>
            <span className="cosmos-page-field-value">{label}</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Indexed items</span>
            <span className="cosmos-page-field-value">0</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">World Epoch</span>
            <span className="cosmos-page-field-value">{worldEpoch}</span>
          </div>
        </div>
        <div className="cosmos-orb-dropdown-search" style={{ padding: 0, borderBottom: 0 }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search knowledge in this scope…"
            aria-label="Search knowledge"
          />
        </div>
        <div className="cosmos-page-actions">
          <button type="button" className="cosmos-page-btn primary" onClick={() => onSelectScope('scope:L9')}>
            Open Workspace (L9)
          </button>
          <button type="button" className="cosmos-page-btn" onClick={onCreateCard}>
            + New Card
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="cosmos-start-page">
      <div className="cosmos-page-header">
        <h2 className="cosmos-page-title">Dashboard</h2>
        <span className="cosmos-page-badge">{level}</span>
      </div>
      <ScopeCardView
        data={{
          levelCode: level === 'Absolute' ? 'ABS' : `L${level.slice(1)}`,
          icon: level === 'Absolute' ? '◐' : '●',
          title: label,
          subtitle: 'Central hub for scoped navigation and actions.',
          statusText: 'All systems nominal',
          kpis: [
            { label: 'Scope', value: level },
            { label: 'Epoch', value: worldEpoch },
            { label: 'Cards', value: '1' },
          ],
          actions: [
            { id: 'open-workspace', label: 'Open Workspace', icon: '▣', primary: true, onClick: () => onSelectScope('scope:L9') },
            { id: 'new-card', label: 'New Card', icon: '+', onClick: onCreateCard },
          ],
        }}
      />
    </section>
  );
}
