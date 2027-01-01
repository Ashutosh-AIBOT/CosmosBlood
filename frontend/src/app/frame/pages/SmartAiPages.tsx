import React from 'react';
import { CosmosAgentPanel } from '../../ai/CosmosAgentPanel.tsx';

interface SmartAiPagesProps {
  item: string;
  level: string;
  cardId: string;
  worldEpoch: number;
  clis: { id: string; binary: string; min_version: string; installed?: boolean }[];
  mcp: { mode?: string; connected_clients?: number; pending_approvals?: number } | null;
  accountKey?: string;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

const PRESETS: Record<string, { title: string; subtitle: string; description: string }> = {
  hermes: {
    title: 'Hermes',
    subtitle: 'Secure messaging agent',
    description: 'Hermes handles scoped message routing and delivery across your identity hierarchy.',
  },
  paperclip: {
    title: 'Paperclip',
    subtitle: 'Attachments & artifacts agent',
    description: 'Paperclip manages scoped file attachments, code snippets, and artifact storage.',
  },
  openclaw: {
    title: 'OpenClaw',
    subtitle: 'Computer-use & browser automation',
    description: 'OpenClaw provides guarded computer-use and browser automation capabilities.',
  },
};

export function SmartAiPages({
  item,
  level,
  cardId,
  worldEpoch,
  clis,
  mcp,
  accountKey,
  onOpenSettingsSection,
}: SmartAiPagesProps): React.JSX.Element {
  if (item === 'cosmos-agent') {
    return (
      <section className="cosmos-smart-ai-page">
        <div className="cosmos-page-header">
          <h2 className="cosmos-page-title">Cosmos Agent</h2>
          <span className="cosmos-page-badge">{level}</span>
        </div>
        <CosmosAgentPanel
          cardId={cardId}
          scopeLevel={level as any}
          worldEpoch={worldEpoch}
          displayTitle="Cosmos Agent"
          clis={clis}
          mcp={mcp}
          accountKey={accountKey ?? undefined}
          onOpenSettingsSection={onOpenSettingsSection}
        />
      </section>
    );
  }

  const preset = PRESETS[item];
  if (!preset) {
    return (
      <section className="cosmos-smart-ai-page">
        <div className="cosmos-page-header">
          <h2 className="cosmos-page-title">Agent</h2>
          <span className="cosmos-page-badge">{item}</span>
        </div>
        <p className="cosmos-page-empty">Agent preset not found.</p>
      </section>
    );
  }

  return (
    <section className="cosmos-smart-ai-page">
      <div className="cosmos-page-header">
        <h2 className="cosmos-page-title">{preset.title}</h2>
        <span className="cosmos-page-badge">{level}</span>
      </div>
      <p className="cosmos-page-subtitle">{preset.subtitle}</p>
      <div className="cosmos-page-description">{preset.description}</div>
      <div className="cosmos-page-actions">
        <button type="button" className="cosmos-page-btn primary" onClick={() => onOpenSettingsSection?.('ai-accounts')}>
          Configure AI Accounts
        </button>
        <button type="button" className="cosmos-page-btn" onClick={() => onOpenSettingsSection?.('mcp-servers')}>
          Configure MCP Servers
        </button>
      </div>
      <p className="cosmos-page-empty">Agent-specific interface coming in next release.</p>
    </section>
  );
}
