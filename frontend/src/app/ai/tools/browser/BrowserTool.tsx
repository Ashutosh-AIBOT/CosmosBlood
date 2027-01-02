import React, { useState } from 'react';
import { browserCapture } from '../../toolClients.ts';
import './browser.css';

export interface BrowserToolProps {
  csrfToken?: string | null;
}

interface CaptureView {
  url: string;
  title: string;
  content: string;
  png_base64: string;
  byte_len: number;
}

export function BrowserTool({ csrfToken }: BrowserToolProps): React.JSX.Element {
  const [url, setUrl] = useState('https://example.com');
  const [busy, setBusy] = useState(false);
  const [capture, setCapture] = useState<CaptureView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const runCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = url.trim();
    if (!u || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await browserCapture(u, csrfToken);
    if (res === null) {
      setNotice('Capture failed (invalid URL, blocked target, browser unavailable, or capture error).');
    } else {
      setCapture({
        url: res.url,
        title: res.title,
        content: res.content,
        png_base64: res.png_base64,
        byte_len: res.byte_len,
      });
    }
    setBusy(false);
  };

  return (
    <div className="cosmos-tool-browser">
      <form className="cosmos-tool-browser-form" onSubmit={(e) => void runCapture(e)}>
        <div className="cosmos-tool-browser-bar">
          <span className="cosmos-aw-mono" aria-hidden="true">URL</span>
          <input
            type="text"
            className="cosmos-tool-browser-input"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="Capture URL"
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
          {busy ? 'Capturing…' : 'Capture'}
        </button>
      </form>

      {capture !== null && (
        <div className="cosmos-tool-browser-preview" data-testid="browser-preview">
          {capture.png_base64 !== '' && (
            <img
              src={`data:image/png;base64,${capture.png_base64}`}
              alt={`Headless capture of ${capture.url}`}
              data-testid="browser-preview-img"
            />
          )}
          {capture.title !== '' && (
            <p className="cosmos-tool-browser-title" data-testid="browser-title">
              {capture.title}
            </p>
          )}
          {capture.content !== '' && (
            <details className="cosmos-tool-browser-content" data-testid="browser-content">
              <summary>Page content</summary>
              <pre>{capture.content}</pre>
            </details>
          )}
          <span className="cosmos-tool-browser-meta cosmos-aw-muted">
            {Math.max(1, Math.round(capture.byte_len / 1024))} KiB captured via CDP session
          </span>
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-browser-note">
        <strong>Real CDP session capture</strong>
        <p className="cosmos-aw-muted">
          Captures the URL in a real CDP session on headless Chromium (public http/https origins
          only; private and metadata targets are blocked server-side). wss:// remote targets are
          pending the unaudited TLS layer — ticket 127. Shortcut:{' '}
          <span className="cosmos-aw-mono">Ctrl+Shift+B</span>
        </p>
      </div>
    </div>
  );
}