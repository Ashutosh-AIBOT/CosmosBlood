import React from 'react';
import {
  CosmosAgentPanel,
  type AgentCliEntry,
  type AgentMcpStatus,
} from './CosmosAgentPanel.tsx';

interface AiModeShellProps {
  clis: AgentCliEntry[];
  mcp: AgentMcpStatus | null;
  scopeLevel?: string;
  worldEpoch?: number;
  accountKey?: string;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

/**
 * Full-screen AI Mode host — renders the exact same unified CosmosAgentPanel
 * used inside every L1-L10 card (zero duplicate UI or settings).
 */
export function AiModeShell({
  clis,
  mcp,
  scopeLevel = 'L8',
  worldEpoch = 1,
  accountKey,
  onOpenSettingsSection,
}: AiModeShellProps): React.JSX.Element {
  return (
    <CosmosAgentPanel
      cardId="global-ai"
      scopeLevel={scopeLevel}
      worldEpoch={worldEpoch}
      displayTitle="Cosmos Agent"
      clis={clis}
      mcp={mcp}
      accountKey={accountKey}
      onOpenSettingsSection={onOpenSettingsSection}
    />
  );
}
