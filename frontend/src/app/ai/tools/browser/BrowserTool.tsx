import React from 'react';
import './browser.css';

export function BrowserTool(): React.JSX.Element {
  return (
    <div className="cosmos-tool-browser">
      <strong>Embedded browser — backend not mounted</strong>
      <p className="cosmos-aw-muted">
        This pane needs the live CDP browser backend (packages/browser session pool + bridge
        pairing), which is scheduled as a P3 live-integration ticket. Until then there is nothing
        real to attach to, so no preview is mounted here on purpose.
      </p>
      <p className="cosmos-aw-muted">
        Desktop preview will mount an isolated Electron <code>WebContentsView</code> once the
        browser backend is live. Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+B</span>
      </p>
    </div>
  );
}