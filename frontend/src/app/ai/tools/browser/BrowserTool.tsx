import React, { useState } from 'react';
import { browserPreview } from '../../toolClients.ts';
import './browser.css';

export interface BrowserToolProps {
  csrfToken?: string | null;
}

export function BrowserTool({ csrfToken }: BrowserToolProps): React.JSX.Element {
  const [url, setUrl] = useState('https://example.com');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ url: string; png_base64: string; byte_len: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const runPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = url.trim();
    if (!u || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await browserPreview(u, csrfToken);
    if (res === null) {
      setNotice('Preview failed (invalid URL, blocked target, or browser unavailable).');
    } else {
      setPreview({ url: res.url, png_base64: res.png_base64, byte_len: res.byte_len });
    }
    setBusy(false);
  };

  return (
    <div className="cosmos-tool-browser">
      <form className="cosmos-tool-browser-form" onSubmit={(e) => void runPreview(e)}>
        <div className="cosmos-tool-browser-bar">
          <span className="cosmos-aw-mono" aria-hidden="true">URL</span>
          <input
            type="text"
            className="cosmos-tool-browser-input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="Preview URL"
            placeholder="https://example.com"
            data-testid="browser-url"
          />
        </div>
        <button
          type="submit"
          className="cosmos-tool-browser-btn"
          disabled={!url.trim() || busy}
          data-testid="browser-preview-btn"
        >
          {busy ? 'Rendering…' : 'Preview'}
        </button>
      </form>

      {preview !== null && (
        <div className="cosmos-tool-browser-preview" data-testid="browser-preview">
          <img
            src={`data:image/png;base64,${preview.png_base64}`}
            alt={`Headless capture of ${preview.url}`}
            data-testid="browser-preview-img"
          />
          <span className="cosmos-aw-muted">
            {Math.max(1, Math.round(preview.byte_len / 1024))} KiB captured via headless Chromium
          </span>
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-browser-note">
        <strong>Static headless capture</strong>
        <p className="cosmos-aw-muted">
          Renders the URL in a real headless Chromium (public http/https origins only; private and
          metadata targets are blocked server-side). Interactive CDP sessions await the native
          WebSocket binding — ticket 127. Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+B</span>
        </p>
      </div>
    </div>
  );
}