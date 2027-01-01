import React, { useEffect, useMemo, useState } from 'react';
import { AuthGate } from './app/auth/AuthGate.tsx';
import { CommandPalette, type PaletteMode } from './app/palette/CommandPalette.tsx';
import { createSessionRuntime } from './app/session.ts';
import { SettingsPanel } from './app/settings/SettingsPanel.tsx';
import { AiModeShell } from './app/ai/AiModeShell.tsx';
import { ProfileModeView } from './app/profile/ProfileModeView.tsx';
import { WorkspaceModeView } from './app/workspace/WorkspaceModeView.tsx';
import { CreateCardModal } from './app/workspace/CreateCardModal.tsx';
import { DeleteCardModal } from './app/workspace/DeleteCardModal.tsx';
import { SharedAgentProvider } from './app/ai/useSharedAgentStore.tsx';
import { CosmosTopBar } from './app/topbar/CosmosTopBar.tsx';
import { createScopePurgeRegistry } from './app/scope/scopePurge.ts';
import { type ScopeTarget, parseScopeKey } from './shared/contracts/accessScope.ts';
import {
  activeCard,
  addCard,
  createInitialWorkspaceState,
  deleteCard,
  setActiveCard,
  setCardMode,
  togglePalette,
  toggleSplit,
  type WorkspaceMode,
} from './app/workspace/workspaceStore.ts';
import { McpApprovalPanel, type McpApprovalItem } from './app/mcp/McpApprovalPanel.tsx';
import { type SettingsSectionKey } from './modes/settings/settingsCatalog.ts';
import './app/ui-panels.css';
import './app/topbar/topbar.css';
import './app/topbar/topbar-popover.css';
import './app/ai/ai-layout.css';
import './app/workspace/workspace-layout.css';
import './app/workspace/workspace-card.css';
import './app/ai/ai-components.css';
import './app/profile/profile.css';
import './app/frame/cardFrame.css';

type TopMode = 'workspace' | 'profile' | 'ai' | 'settings';

interface HealthPayload {
  status?: string;
  engine?: string;
  db_ok?: boolean;
}
interface CliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
}
interface McpStatus {
  mode?: string;
  pending_approvals?: number;
  connected_clients?: number;
}

export function App(): React.JSX.Element {
  const runtime = useMemo(() => createSessionRuntime(''), []);
  const [mode, setMode] = useState<TopMode>('workspace');
  const [section, setSection] = useState<SettingsSectionKey>('profile');
  const [dark, setDark] = useState(true);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [clis, setClis] = useState<CliEntry[]>([]);
  const [mcp, setMcp] = useState<McpStatus | null>(null);
  const [workspace, setWorkspace] = useState(createInitialWorkspaceState());
  const [approvals, setApprovals] = useState<McpApprovalItem[]>([
    { id: 'apr-1', toolName: 'dangerous_write', target: '/tmp/demo.txt', status: 'pending' },
  ]);
  const [draft, setDraft] = useState('');
  const [createCardOpen, setCreateCardOpen] = useState(false);
  const [deleteCardOpen, setDeleteCardOpen] = useState(false);
  const [deleteCardTitle, setDeleteCardTitle] = useState('');
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(true);
  const creatorUnlocked = !authRequired;
  const [scopeOptions, setScopeOptions] = useState<{ key: string; label: string; level: string }[]>([
    { key: 'person:owner', label: 'User (Earthly Identity) · L8', level: 'L8' },
    { key: 'scope:L9', label: 'Company / Workspace (L9)', level: 'L9' },
  ]);
  const purgeRegistry = useMemo(() => createScopePurgeRegistry(1), []);

  const [activeScope, setActiveScope] = useState<ScopeTarget>({
    level: 'L8',
    scopeId: 'owner',
    entityId: null,
    label: 'User (Earthly Identity)',
    personName: 'Owner',
    creatorUnlocked,
  });
  const [accountKey, setAccountKey] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    const key = activeScope.personName
      ? `person:${activeScope.personName.toLowerCase().replace(/\s+/g, '-')}`
      : activeScope.scopeId ?? null;
    setAccountKey(key);
  }, [activeScope.personName, activeScope.scopeId]);

  useEffect(() => {
    return runtime.auth.subscribe((snap) => {
      setCsrfToken(snap.csrfToken);
    });
  }, [runtime.auth]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [h, c, m, s] = await Promise.all([
          fetch('/api/v1/health'),
          fetch('/api/v1/cli-registry/detect'),
          fetch('/api/v1/mcp/status'),
          fetch('/api/v1/auth/status', { credentials: 'same-origin' }),
        ]);
        if (!active) return;
        if (h.ok) setHealth((await h.json()) as HealthPayload);
        if (c.ok) {
          const data = (await c.json()) as { clis?: CliEntry[] };
          if (Array.isArray(data.clis)) setClis(data.clis);
        }
        if (m.ok) setMcp((await m.json()) as McpStatus);
        if (s.ok) {
          const data = (await s.json()) as { auth_required?: boolean };
          setAuthRequired(Boolean(data.auth_required));
        }
      } catch {
        if (!active) return;
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setWorkspace((s) => togglePalette(s, true));
      }
      if (e.key === 'Escape') {
        setWorkspace((s) => (s.paletteOpen ? togglePalette(s, false) : s));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const active = activeCard(workspace);
  const pending = approvals.filter((a) => a.status === 'pending').length;

  const decide = (id: string, action: 'approve' | 'deny') => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: action === 'approve' ? 'approved' : 'denied' } : a)),
    );
  };

  const handlePaletteMode = (next: PaletteMode) => {
    setMode(next);
  };

  const handlePaletteSection = (nextSection: SettingsSectionKey) => {
    setMode('settings');
    setSection(nextSection);
  };

  const handleCreateCard = (title: string) => {
    setWorkspace((s) => addCard(s, { id: `card-${Date.now()}`, title, mode: 'Normal' }));
    setCreateCardOpen(false);
  };

  const handleDeleteCard = (id: string) => {
    const card = workspace.cards.find((c) => c.id === id);
    setDeleteCardTitle(card?.title ?? '');
    setDeleteCardOpen(true);
  };

  const handleConfirmDelete = () => {
    setWorkspace((s) => deleteCard(s, deleteCardTitle ? workspace.cards.find((c) => c.title === deleteCardTitle)?.id ?? '' : ''));
    setDeleteCardOpen(false);
    setDeleteCardTitle('');
  };

  const handleScopeSelect = (key: string) => {
    const nextEpoch = purgeRegistry.getWorldEpoch() + 1;
    purgeRegistry.purgeAndAdvance(nextEpoch);
    const parsed = parseScopeKey(key);
    if (!parsed) return;
    const { level, entityId } = parsed;
    setActiveScope((prev) => ({
      ...prev,
      level,
      scopeId: entityId ?? null,
      entityId,
      label: level === 'Absolute' ? 'Absolute' : `L${level.slice(1)}`,
    }));
    // In Phase 2 backend integration, call POST /api/v1/scope/switch here
    // and update activeScope / worldEpoch from the response.
  };

  return (
    <AuthGate controller={runtime.auth}>
      <SharedAgentProvider accountKey={accountKey}>
        <div className="cosmos-shell">
          <CosmosTopBar
            mode={mode}
            setMode={setMode}
            dark={dark}
            setDark={setDark}
            activeScope={activeScope}
            creatorUnlocked={creatorUnlocked}
            onScopeSelect={handleScopeSelect}
            mcpMode={mcp?.mode ?? 'review'}
            mcpPending={pending}
            apiStatus={health?.status ?? 'offline'}
            onOpenPalette={() => setWorkspace((s) => togglePalette(s, true))}
            onSignOut={() => void runtime.auth.logout(false)}
          >
            <span className="cosmos-badge">Active card: {active.title} ({active.mode})</span>
          </CosmosTopBar>

          <main className="cosmos-main">
            {mode === 'settings' ? (
              <SettingsPanel
                section={section}
                onSelectSection={setSection}
                baseUrl=""
                csrfToken={csrfToken}
                clis={clis}
                mcp={mcp}
                health={health}
              />
            ) : mode === 'workspace' ? (
              <WorkspaceModeView
                state={workspace}
                activeScope={activeScope}
                creatorUnlocked={creatorUnlocked}
                onSelectScope={handleScopeSelect}
                onSelectCard={(id) => setWorkspace((s) => setActiveCard(s, id))}
                onSetMode={(id, next: WorkspaceMode) => setWorkspace((s) => setCardMode(s, id, next))}
                onToggleSplit={() => setWorkspace((s) => toggleSplit(s))}
                onCreateCard={handleCreateCard}
                onDeleteCard={handleDeleteCard}
                accountKey={accountKey}
              />
            ) : mode === 'ai' ? (
              <AiModeShell
                clis={clis}
                mcp={mcp}
                scopeLevel={activeScope.level}
                worldEpoch={purgeRegistry.getWorldEpoch()}
                accountKey={accountKey}
                onOpenSettingsSection={(sec) => {
                  setMode('settings');
                  setSection(sec);
                }}
              />
            ) : (
              <ProfileModeView />
            )}
          </main>

          <CreateCardModal
            open={createCardOpen}
            onClose={() => setCreateCardOpen(false)}
            onCreate={handleCreateCard}
          />
          <DeleteCardModal
            open={deleteCardOpen}
            cardTitle={deleteCardTitle}
            onClose={() => setDeleteCardOpen(false)}
            onDelete={handleConfirmDelete}
          />

          <CommandPalette
            open={workspace.paletteOpen}
            onClose={() => setWorkspace((s) => togglePalette(s, false))}
            onSelectMode={handlePaletteMode}
            onSelectSettingsSection={handlePaletteSection}
            onToggleTheme={() => setDark((d) => !d)}
          />
        </div>
      </SharedAgentProvider>
    </AuthGate>
  );
}
