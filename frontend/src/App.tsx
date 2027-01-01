import React, { useEffect, useMemo, useState } from 'react';
import { AuthGate } from './app/auth/AuthGate.tsx';
import { CommandPalette, type PaletteMode } from './app/palette/CommandPalette.tsx';
import { createSessionRuntime } from './app/session.ts';
import { SettingsPanel } from './app/settings/SettingsPanel.tsx';
import { WorkspacePanel } from './app/workspace/WorkspacePanel.tsx';
import { AiModeShell } from './app/ai/AiModeShell.tsx';
import {
  activeCard,
  createInitialWorkspaceState,
  setActiveCard,
  setCardMode,
  togglePalette,
  toggleSplit,
  type WorkspaceMode,
} from './app/workspace/workspaceStore.ts';
import { McpApprovalPanel, type McpApprovalItem } from './app/mcp/McpApprovalPanel.tsx';
import { type SettingsSectionKey } from './modes/settings/settingsCatalog.ts';
import './app/ui-panels.css';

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

const MODES: readonly { id: TopMode; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'profile', label: 'Profile' },
  { id: 'ai', label: 'AI' },
  { id: 'settings', label: 'Settings' },
];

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
  const [csrfToken, setCsrfToken] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    return runtime.auth.subscribe((snap) => {
      setCsrfToken(snap.csrfToken);
    });
  }, [runtime.auth]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [h, c, m] = await Promise.all([
          fetch('/api/v1/health'),
          fetch('/api/v1/cli-registry/detect'),
          fetch('/api/v1/mcp/status'),
        ]);
        if (!active) return;
        if (h.ok) setHealth((await h.json()) as HealthPayload);
        if (c.ok) {
          const data = (await c.json()) as { clis?: CliEntry[] };
          if (Array.isArray(data.clis)) setClis(data.clis);
        }
        if (m.ok) setMcp((await m.json()) as McpStatus);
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

  return (
    <AuthGate controller={runtime.auth}>
      <div className="cosmos-shell">
        <header className="cosmos-topbar">
          <nav className="cosmos-nav" aria-label="Cosmos modes">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="cosmos-nav-btn"
                aria-current={mode === item.id ? 'page' : undefined}
                onClick={() => setMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="cosmos-nav">
            <span className="cosmos-badge">Active card: {active.title} ({active.mode})</span>
            <span className="cosmos-badge">MCP: {mcp?.mode ?? 'review'} ({pending} pending)</span>
            <span className="cosmos-badge">API: {health?.status ?? 'offline'}</span>
            <button type="button" className="cosmos-nav-btn" onClick={() => setWorkspace((s) => togglePalette(s, true))}>
              Command palette
            </button>
            <button type="button" className="cosmos-nav-btn" onClick={() => setDark((d) => !d)}>
              {dark ? 'Light' : 'Dark'}
            </button>
            <button type="button" className="cosmos-nav-btn" onClick={() => void runtime.auth.logout(false)}>
              Sign out
            </button>
          </div>
        </header>

        <main className="cosmos-main">
          {mode === 'settings' ? (
            <SettingsPanel section={section} onSelectSection={setSection} baseUrl="" csrfToken={csrfToken} />
          ) : (
            <>
              <WorkspacePanel
                state={workspace}
                onSelectCard={(id) => setWorkspace((s) => setActiveCard(s, id))}
                onSetMode={(id, next: WorkspaceMode) => setWorkspace((s) => setCardMode(s, id, next))}
                onToggleSplit={() => setWorkspace((s) => toggleSplit(s))}
                onOpenPalette={() => setWorkspace((s) => togglePalette(s, true))}
              />

              {mode === 'ai' ? (
                <AiModeShell
                  clis={clis}
                  mcp={mcp}
                  onSend={(text) => {
                    console.log('AI send:', text);
                    setDraft('');
                  }}
                />
              ) : (
                <section className="cosmos-card cosmos-stack" aria-label="Mode content">
                  <h1>{mode === 'profile' ? 'Profile' : 'Workspace Control'}</h1>
                  <p className="cosmos-muted">
                    {mode === 'profile' && 'Profile identity and defaults (wired through Settings > Profile).'}
                    {mode === 'workspace' && 'Manage cards, split layout, and runtime visibility.'}
                  </p>
                  <label className="cosmos-muted" htmlFor="composer">Prompt</label>
                  <textarea id="composer" className="cosmos-textarea" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Describe a task..." />
                  <div className="cosmos-row">
                    <span className="cosmos-muted">Engine: {health?.engine ?? 'blood'} · DB: {String(health?.db_ok ?? false)}</span>
                    <button type="button" className="cosmos-btn-primary" disabled={!draft.trim()} onClick={() => setDraft('')}>Send</button>
                  </div>
                </section>
              )}

              <McpApprovalPanel items={approvals} onDecide={decide} />

              <section className="cosmos-card cosmos-stack" aria-label="Registered CLIs">
                <div className="cosmos-row">
                  <h2>AI CLI Registry</h2>
                  <span className="cosmos-badge">{clis.length} detected entries</span>
                </div>
                <div className="cosmos-list">
                  {clis.length === 0 ? <p className="cosmos-muted">No CLI detection data (backend offline).</p> : clis.map((cli) => (
                    <div key={cli.id} className="cosmos-row cosmos-card">
                      <div>
                        <strong>{cli.id}</strong>
                        <div className="cosmos-muted">{cli.binary} &gt;= {cli.min_version}</div>
                      </div>
                      <span className="cosmos-badge">{cli.installed ? 'Installed' : 'Missing'}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>

        <CommandPalette
          open={workspace.paletteOpen}
          onClose={() => setWorkspace((s) => togglePalette(s, false))}
          onSelectMode={handlePaletteMode}
          onSelectSettingsSection={handlePaletteSection}
          onToggleTheme={() => setDark((d) => !d)}
        />
      </div>
    </AuthGate>
  );
}
