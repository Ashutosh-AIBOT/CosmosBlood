import React, { useState } from 'react';
import './browser.css';

export function BrowserTool(): React.JSX.Element {
  const [url, setUrl] = useState('http://127.0.0.1:43065');

  return (
    <div className="cosmos-tool-browser">
      <div className="cosmos-tool-browser-bar">
        <span className="cosmos-aw-mono" aria-hidden="true">URL</span>
        <input
          type="text"
          className="cosmos-tool-browser-input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="Browser preview URL"
          placeholder="https://example.com"
        />
      </div>

      <div className="cosmos-tool-browser-note">
        <strong>Phase 6 ready — Embedded Browser</strong>
        <p className="cosmos-aw-muted">
          Native desktop preview will mount an isolated Electron <code>WebContentsView</code> bound to{' '}
          <code className="cosmos-aw-mono">{url || 'about:blank'}</code>.
        </p>
        <p className="cosmos-aw-muted">
          Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+B</span>
        </p>
      </div>
    </div>
  );
}
