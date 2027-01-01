import React from 'react';
import {
  CosmosAgentPanel,
  type AgentCliEntry,
  type AgentMcpStatus,
} from './CosmosAgentPanel.tsx';

type Level = 'Absolute' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10';

export interface CardAgentHostProps {
  cardId: string;
  scopeLevel: Level;
  worldEpoch: number;
  displayTitle: string;
  clis?: AgentCliEntry[];
  mcp?: AgentMcpStatus | null;
  compact?: boolean;
  accountKey?: string;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

/**
 * Per-card Cosmos Agent host — delegates straight to the exact same
 * CosmosAgentPanel rendered in full-screen AI Mode.
 */
export function CardAgentHost({
  cardId,
  scopeLevel,
  worldEpoch,
  displayTitle,
  clis = [],
  mcp = null,
  compact = false,
  accountKey,
  onOpenSettingsSection,
}: CardAgentHostProps): React.JSX.Element {
  return (
    <CosmosAgentPanel
      cardId={cardId}
      scopeLevel={scopeLevel}
      worldEpoch={worldEpoch}
      displayTitle={displayTitle}
      clis={clis}
      mcp={mcp}
      compact={compact}
      accountKey={accountKey}
      onOpenSettingsSection={onOpenSettingsSection}
    />
  );
}
