import React from 'react';
import type { AgentCliEntry } from '../CosmosAgentPanel.tsx';
import { AgentCliDiscoveryStrip } from './AgentCliDiscoveryStrip.tsx';

export interface AgentEmptyStateProps {
  displayTitle: string;
  scopeLevel: string;
  clis: AgentCliEntry[];
  starters: string[];
  error: string | null;
  cliStripDismissed: boolean;
  onDismissCliStrip: () => void;
  onManageAccounts?: () => void;
  onSelectStarter: (text: string) => void;
  composer: React.ReactNode;
}

export function AgentEmptyState({
  displayTitle,
  scopeLevel,
  clis,
  starters,
  error,
  cliStripDismissed,
  onDismissCliStrip,
  onManageAccounts,
  onSelectStarter,
  composer,
}: AgentEmptyStateProps): React.JSX.Element {
  return (
    <div className="cosmos-aw-empty-state">
      <div className="cosmos-aw-hero">
        <span className="cosmos-aw-hero-eyebrow">
          Cosmos Agent · {scopeLevel}
        </span>
        <h1 className="cosmos-aw-hero-title">What should we build next?</h1>
        <p className="cosmos-aw-hero-sub">
          Working inside <strong>{displayTitle}</strong> with scoped tools alongside chat.
        </p>
      </div>

      <div className="cosmos-aw-hero-composer">
        {composer}
      </div>

      {!cliStripDismissed && (
        <AgentCliDiscoveryStrip
          clis={clis}
          onManage={onManageAccounts}
          onDismiss={onDismissCliStrip}
        />
      )}

      <div className="cosmos-aw-hero-starters" aria-label="Starter prompts">
        {starters.map((starter) => (
          <button
            key={starter}
            type="button"
            className="cosmos-aw-starter-chip"
            onClick={() => onSelectStarter(starter)}
          >
            {starter}
          </button>
        ))}
      </div>

      {error && (
        <div className="cosmos-aw-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
