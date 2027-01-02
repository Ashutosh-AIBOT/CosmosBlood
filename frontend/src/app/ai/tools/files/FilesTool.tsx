import React, { useState } from 'react';
import { FilesBrowser } from './FilesBrowser.tsx';
import { FileEditor } from './FileEditor.tsx';
import { workspaceFilesAction } from '../../toolClients.ts';
import './files.css';

export interface FilesToolProps {
  csrfToken?: string | null;
}

export function FilesTool({ csrfToken }: FilesToolProps): React.JSX.Element {
  const [mode, setMode] = useState<'browse' | 'search'>('browse');
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [newPath, setNewPath] = useState('');
  const [newContents, setNewContents] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const createFile = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = newPath.trim();
    if (!p) return;
    setNotice(null);
    const ok = await workspaceFilesAction('create', p, csrfToken, { contents: newContents });
    if (ok) {
      setNewPath('');
      setNewContents('');
      setOpenPath(p);
      setReloadKey((k) => k + 1);
    } else {
      setNotice('Create failed (path exists, unsafe, or too large).');
    }
  };

  return (
    <div className="cosmos-tool-files">
      <div className="cosmos-tool-files-tabs" role="tablist" aria-label="Files tool modes">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'browse'}
          className={`cosmos-tool-files-tab${mode === 'browse' ? ' is-active' : ''}`}
          onClick={() => setMode('browse')}
          data-testid="files-tab-browse"
        >
          Browse
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'search'}
          className={`cosmos-tool-files-tab${mode === 'search' ? ' is-active' : ''}`}
          onClick={() => setMode('search')}
          data-testid="files-tab-search"
        >
          Search
        </button>
      </div>

      {mode === 'browse' ? (
        <>
          <form className="cosmos-tool-files-newform" onSubmit={(e) => void createFile(e)}>
            <input
              type="text"
              className="cosmos-tool-files-input"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="new/file.txt"
              aria-label="New file path"
              data-testid="files-new-path"
            />
            <input
              type="text"
              className="cosmos-tool-files-input"
              value={newContents}
              onChange={(e) => setNewContents(e.target.value)}
              placeholder="contents (optional)"
              aria-label="New file contents"
            />
            <button
              type="submit"
              className="cosmos-tool-files-btn"
              disabled={!newPath.trim()}
              data-testid="files-new-create"
            >
              Create
            </button>
          </form>

          {openPath ? (
            <FileEditor
              path={openPath}
              csrfToken={csrfToken}
              onClose={() => setOpenPath(null)}
              onDeleted={() => {
                setOpenPath(null);
                setReloadKey((k) => k + 1);
              }}
            />
          ) : (
            <FilesBrowser
              csrfToken={csrfToken}
              reloadKey={reloadKey}
              onOpenFile={(p) => setOpenPath(p)}
            />
          )}
        </>
      ) : (
        <FilesSearch csrfToken={csrfToken} />
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-files-note">
        <p className="cosmos-aw-muted">
          Workspace-root scoped; traversal and secret files are blocked server-side.
          Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+E</span>
        </p>
      </div>
    </div>
  );
}

function FilesSearch({ csrfToken }: { csrfToken?: string | null }): React.JSX.Element {
  const [pattern, setPattern] = useState('');
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<Array<{ path: string; line?: number; text?: string }>>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = pattern.trim();
    if (!q || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken?.trim()) headers['X-Cosmos-CSRF'] = csrfToken.trim();
      const res = await fetch('/api/v1/workspace/search', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({ pattern: q }),
      });
      if (!res.ok) {
        setMatches([]);
        setNotice(`Search returned HTTP ${res.status}.`);
        return;
      }
      const data = (await res.json()) as { matches?: Array<{ path: string; line?: number; text?: string }> };
      const list = Array.isArray(data.matches) ? data.matches.slice(0, 30) : [];
      setMatches(list);
      if (list.length === 0) setNotice('No matches found for that pattern.');
    } catch {
      setMatches([]);
      setNotice('Workspace search endpoint unreachable.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="cosmos-tool-files-form" onSubmit={(e) => void handleSearch(e)}>
        <input
          type="text"
          className="cosmos-tool-files-input"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Search workspace text…"
          aria-label="Search workspace files"
        />
        <button type="submit" className="cosmos-tool-files-btn" disabled={!pattern.trim() || busy}>
          {busy ? '…' : 'Search'}
        </button>
      </form>
      {matches.length > 0 && (
        <div className="cosmos-tool-files-results">
          {matches.map((m, i) => (
            <div key={`${m.path}-${m.line ?? i}`} className="cosmos-tool-files-hit">
              <span className="cosmos-tool-files-path">
                {m.path}
                {m.line ? `:${m.line}` : ''}
              </span>
              {m.text && <span className="cosmos-tool-files-snippet">{m.text}</span>}
            </div>
          ))}
        </div>
      )}
      {notice && <p className="cosmos-aw-muted">{notice}</p>}
    </>
  );
}