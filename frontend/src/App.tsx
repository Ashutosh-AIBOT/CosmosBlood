import React, { useEffect, useState } from 'react';
import { SETTINGS_CATALOG, type SettingsSectionKey } from './modes/settings/settingsCatalog.ts';

type TopMode = 'workspace' | 'profile' | 'ai' | 'settings';

interface HealthPayload {
  status?: string;
  engine?: string;
  state?: string;
  db_ok?: boolean;
}

interface CliEntry {
  id: string;
  binary: string;
  min_version: string;
  installed?: boolean;
  resolved_path?: string | null;
}

interface McpStatus {
  visible?: boolean;
  connected_clients?: number;
  pending_approvals?: number;
  mode?: string;
}

const MODES: readonly { id: TopMode; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'profile', label: 'Profile' },
  { id: 'ai', label: 'AI' },
  { id: 'settings', label: 'Settings' },
];

export function App() {
  const [mode, setMode] = useState<TopMode>('ai');
  const [section, setSection] = useState<SettingsSectionKey>('profile');
  const [draft, setDraft] = useState('');
  const [dark, setDark] = useState(true);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [clis, setClis] = useState<CliEntry[]>([]);
  const [mcp, setMcp] = useState<McpStatus | null>(null);
  const [sseStatus, setSseStatus] = useState<'connecting' | 'connected' | 'offline'>('connecting');

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [hRes, cRes, mRes] = await Promise.all([
          fetch('/api/v1/health'),
          fetch('/api/v1/cli-registry/detect'),
          fetch('/api/v1/mcp/status'),
        ]);
        if (!active) return;
        if (hRes.ok) setHealth(await hRes.json());
        if (cRes.ok) {
          const data = await cRes.json();
          if (Array.isArray(data.clis)) setClis(data.clis);
        }
        if (mRes.ok) setMcp(await mRes.json());
        setSseStatus('connected');
      } catch {
        if (active) setSseStatus('offline');
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const activeMeta = SETTINGS_CATALOG.find((s) => s.id === section) ?? SETTINGS_CATALOG[0];

  return (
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
          <span className="cosmos-badge">
            MCP: {mcp?.mode ?? 'view'} ({mcp?.pending_approvals ?? 0} pending)
          </span>
          <span className="cosmos-badge">
            API: {health?.status ?? sseStatus}
          </span>
          <button type="button" className="cosmos-nav-btn" onClick={() => setDark((d) => !d)}>
            {dark ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <main className="cosmos-main">
        {mode === 'settings' ? (
          <section className="cosmos-settings-grid" aria-label="Global Settings Hub">
            <aside className="cosmos-card cosmos-settings-nav">
              {SETTINGS_CATALOG.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cosmos-nav-btn"
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={() => setSection(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </aside>
            <div className="cosmos-card">
              <h1>{activeMeta.label}</h1>
              <p>Group: {activeMeta.group}</p>
              <p>Engine: {health?.engine ?? 'blood'} · DB connected: {String(health?.db_ok ?? false)}</p>
            </div>
          </section>
        ) : (
          <>
            <section className="cosmos-card cosmos-composer" aria-label="Launch composer">
              <h1>{mode === 'ai' ? 'AI Workspace' : mode === 'profile' ? 'Profile' : 'Workspace'}</h1>
              <label htmlFor="composer">What should we work on?</label>
              <textarea
                id="composer"
                className="cosmos-textarea"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Describe a task or ask a question..."
              />
              <button type="button" className="cosmos-btn-primary" disabled={!draft.trim()}>
                Send
              </button>
            </section>
            <section className="cosmos-card" aria-label="Registered CLIs">
              <h2>AI CLI Registry ({clis.length})</h2>
              <div className="cosmos-cli-list">
                {clis.map((cli) => (
                  <div key={cli.id} className="cosmos-card">
                    <strong>{cli.id}</strong>
                    <div>{cli.binary} &gt;= {cli.min_version}</div>
                    <div>{cli.installed ? 'Installed' : 'Not found in PATH'}</div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
