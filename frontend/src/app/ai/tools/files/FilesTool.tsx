import React, { useEffect, useRef, useState } from 'react';
import './files.css';

interface SearchMatch {
  path: string;
  line?: number;
  text?: string;
}

export interface FilesToolProps {
  csrfToken?: string | null;
}

export function FilesTool({ csrfToken }: FilesToolProps): React.JSX.Element {
  const [pattern, setPattern] = useState('');
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = pattern.trim();
    if (!q || busy) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setNotice(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (csrfToken?.trim()) headers['X-Cosmos-CSRF'] = csrfToken.trim();
      const res = await fetch('/api/v1/workspace/search', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        signal: controller.signal,
        body: JSON.stringify({ pattern: q }),
      });
      if (controller.signal.aborted) return;
      if (!res.ok) {
        setMatches([]);
        setNotice(`Search returned HTTP ${res.status}. Full file tree lands in Phase 2.`);
        return;
      }
      const data = (await res.json()) as { matches?: SearchMatch[]; exit_code?: number };
      if (controller.signal.aborted) return;
      const list = Array.isArray(data.matches) ? data.matches.slice(0, 30) : [];
      setMatches(list);
      if (list.length === 0) setNotice('No matches found for that pattern.');
    } catch {
      if (controller.signal.aborted) return;
      setMatches([]);
      setNotice('Workspace search endpoint unreachable. Phase 2 adds local file browsing.');
    } finally {
      if (abortRef.current === controller) setBusy(false);
    }
  };

  return (
    <div className="cosmos-tool-files">
      <form className="cosmos-tool-files-form" onSubmit={(e) => void handleSearch(e)}>
        <input
          type="text"
          className="cosmos-tool-files-input"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Search workspace text…"
          aria-label="Search workspace files"
        />
        <button
          type="submit"
          className="cosmos-tool-files-btn"
          disabled={!pattern.trim() || busy}
        >
          {busy ? '…' : 'Search'}
        </button>
      </form>

      {matches.length > 0 && (
        <div className="cosmos-tool-files-results">
          {matches.map((m, i) => (
            <div key={`${m.path}-${m.line ?? i}`} className="cosmos-tool-files-hit">
              <span className="cosmos-tool-files-path">
                {m.path}{m.line ? `:${m.line}` : ''}
              </span>
              {m.text && <span className="cosmos-tool-files-snippet">{m.text}</span>}
            </div>
          ))}
        </div>
      )}

      {notice && <p className="cosmos-aw-muted">{notice}</p>}

      <div className="cosmos-tool-files-note">
        <strong>Phase 2 ready — Files &amp; Search</strong>
        <p className="cosmos-aw-muted">
          Quick search calls <code>/api/v1/workspace/search</code>. File tree and inline editor arrive in Phase 2.
        </p>
        <p className="cosmos-aw-muted">
          Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+E</span>
        </p>
      </div>
    </div>
  );
}
