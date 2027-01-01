import React from 'react';
import { ScopeCardView } from '../../workspace/ScopeCardView.tsx';

interface StartPagesProps {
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

const isHighLevel = (level: string) =>
  new Set(['Absolute', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7']).has(level);

export function StartPages({
  level,
  label,
  personName,
  creatorUnlocked,
  scopeId,
  entityId,
  worldEpoch,
  onSelectScope,
  onCreateCard,
  activeCardTitle,
}: StartPagesProps): React.JSX.Element {
  const showPersonal = creatorUnlocked && !isHighLevel(level);
  const passportLabel = showPersonal ? `${label} · ${personName ?? 'Owner'}` : label;

  if (entityId) {
    return (
      <section className="cosmos-start-page">
        <div className="cosmos-page-header">
          <h2 className="cosmos-page-title">About</h2>
          <span className="cosmos-page-badge">{level}</span>
        </div>
        <div className="cosmos-page-meta">
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Scope</span>
            <span className="cosmos-page-field-value">{passportLabel}</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Scope ID</span>
            <span className="cosmos-page-field-value">{scopeId ?? '—'}</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Entity ID</span>
            <span className="cosmos-page-field-value">{entityId ?? '—'}</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">World Epoch</span>
            <span className="cosmos-page-field-value">{worldEpoch}</span>
          </div>
          <div className="cosmos-page-field">
            <span className="cosmos-page-field-label">Personal Name Visible</span>
            <span className="cosmos-page-field-value">{showPersonal ? 'Yes' : 'No (privacy rule)'}</span>
          </div>
        </div>
        {creatorUnlocked && (
          <div className="cosmos-page-actions">
            <button type="button" className="cosmos-page-btn primary" onClick={() => onSelectScope('scope:L9')}>
              Open Workspace (L9)
            </button>
          </div>
        )}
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
