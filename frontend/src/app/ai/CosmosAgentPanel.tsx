import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { matchAgentToolShortcut, type AgentToolId } from '../../shared/contracts/agentTools.ts';
import { useAgentSession } from './useAgentSession.ts';
import { AgentThreadSidebar } from './sidebar/AgentThreadSidebar.tsx';
import { AgentTopBar } from './shell/AgentTopBar.tsx';
import { AgentEmptyState } from './shell/AgentEmptyState.tsx';
import { AgentMessageList } from './messages/AgentMessageList.tsx';
import { AgentComposer, type ComposerMode } from './composer/AgentComposer.tsx';
import { ToolPanelHost } from './tools/ToolPanelHost.tsx';
import './shell/shell.css';

export interface AgentCliEntry { id: string; binary: string; min_version: string; installed?: boolean; }
export interface AgentMcpStatus { mode?: string; connected_clients?: number; pending_approvals?: number; }
export interface CosmosAgentPanelProps {
  cardId: string;
  scopeLevel: string;
  worldEpoch: number;
  displayTitle: string;
  clis: AgentCliEntry[];
  mcp: AgentMcpStatus | null;
  compact?: boolean;
  accountKey?: string;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

const STARTERS = [
  'Explain how this codebase works',
  'Create a scoped task plan for this card',
  'Audit permissions and MCP approvals',
  'Summarize active workspace status',
];
const CLI_STRIP_DISMISS_KEY = 'cosmos:agent:cli-strip-dismissed';

/** Unified Agent Workspace used identically in AI Mode and inside every L1-L10 card. */
export function CosmosAgentPanel({
  cardId, scopeLevel, worldEpoch, displayTitle, clis, mcp, compact = false, accountKey, onOpenSettingsSection,
}: CosmosAgentPanelProps): React.JSX.Element {
  const s = useAgentSession({ cardId, scopeLevel, worldEpoch, accountKey });
  const [sidebarOpen, setSidebarOpen] = useState(!compact);
  const [toolsOpen, setToolsOpen] = useState(!compact);
  const [activeTool, setActiveTool] = useState<AgentToolId | null>(null);
  const [search, setSearch] = useState('');
  const [composerMode, setComposerMode] = useState<ComposerMode>('build');
  const [cliStripDismissed, setCliStripDismissed] = useState<boolean>(() => {
    try { return window.localStorage.getItem(CLI_STRIP_DISMISS_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const matched = matchAgentToolShortcut(e);
      if (!matched) return;
      e.preventDefault();
      setActiveTool(matched);
      setToolsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const installedCount = useMemo(() => clis.filter((c) => c.installed).length, [clis]);

  const handleDismissCliStrip = useCallback(() => {
    setCliStripDismissed(true);
    try { window.localStorage.setItem(CLI_STRIP_DISMISS_KEY, '1'); } catch { /* ignore */ }
  }, []);

  const composerNode = (
    <AgentComposer
      draft={s.draft}
      busy={s.busy}
      selectedCli={s.selectedCli}
      effort={s.effort}
      routingMode={s.routingMode}
      composerMode={composerMode}
      workspaceLabel={scopeLevel}
      contextPercent={s.contextPercent}
      clis={clis}
      floating={s.messages.length === 0}
      onDraftChange={s.setDraft}
      onSelectCli={(cli) => { s.setSelectedCli(cli); s.setRoutingMode(cli === 'auto' ? 'Auto' : 'Pinned'); }}
      onEffortChange={s.setEffort}
      onComposerModeChange={setComposerMode}
      onSend={() => void s.handleSend()}
      onStop={s.handleStop}
    />
  );

  return (
    <section
      className={`cosmos-aw-shell${compact ? ' is-compact' : ''}`}
      aria-label={`Cosmos Agent — ${displayTitle}`}
      data-testid="cosmos-agent-workspace"
    >
      {sidebarOpen && (
        <AgentThreadSidebar
          displayTitle={displayTitle}
          scopeLevel={scopeLevel}
          threads={s.threads}
          activeThreadId={s.activeThreadId}
          pinnedIds={s.pinnedIds}
          search={search}
          accountLabel={accountKey ?? 'Owner'}
          pendingApprovals={mcp?.pending_approvals ?? 0}
          onSearchChange={setSearch}
          onNewThread={s.handleNewThread}
          onSelectThread={s.handleSelectThread}
          onTogglePin={s.handleTogglePin}
          onDeleteThread={(id) => void s.handleDeleteThread(id)}
          onOpenSettings={onOpenSettingsSection ? () => onOpenSettingsSection('ai-accounts') : undefined}
          onCollapse={() => setSidebarOpen(false)}
        />
      )}

      <div className="cosmos-aw-center">
        <AgentTopBar
          scopeLevel={scopeLevel}
          cardId={cardId}
          threadTitle={s.activeThread?.title ?? ''}
          installedCount={installedCount}
          totalClis={clis.length}
          worldEpoch={worldEpoch}
          sidebarOpen={sidebarOpen}
          toolsOpen={toolsOpen}
          hasActiveThread={Boolean(s.activeThread)}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onToggleTools={() => setToolsOpen((v) => !v)}
          onForkThread={() => void s.handleForkThread()}
          onRenameThread={s.handleRenameThread}
          onSaveThread={s.handleSaveTranscript}
          onOpenReview={() => { setActiveTool('review'); setToolsOpen(true); }}
        />

        {s.messages.length === 0 ? (
          <AgentEmptyState
            displayTitle={displayTitle}
            scopeLevel={scopeLevel}
            clis={clis}
            starters={STARTERS}
            error={s.error}
            cliStripDismissed={cliStripDismissed}
            onDismissCliStrip={handleDismissCliStrip}
            onManageAccounts={onOpenSettingsSection ? () => onOpenSettingsSection('ai-accounts') : undefined}
            onSelectStarter={s.setDraft}
            composer={composerNode}
          />
        ) : (
          <>
            <AgentMessageList
              messages={s.messages}
              error={s.error}
              onForkFromMessage={(mid) => void s.handleForkThread(mid)}
              onEditMessage={(m) => s.setDraft(m.content)}
            />
            {composerNode}
          </>
        )}
      </div>

      {toolsOpen && (
        <ToolPanelHost
          activeTool={activeTool}
          onSelectTool={setActiveTool}
          onCollapse={() => setToolsOpen(false)}
          runtime={{
            mcpMode: s.mcpMode,
            onToggleMcpMode: () => s.setMcpMode(s.mcpMode === 'view' ? 'use' : 'view'),
            mcp,
            clis,
            worldEpoch,
            contextPercent: s.contextPercent,
            tokenEstimate: s.tokenEstimate,
            csrfToken: s.csrfToken,
            threadId: s.activeThreadId,
            onOpenSettingsSection,
          }}
        />
      )}
    </section>
  );
}
