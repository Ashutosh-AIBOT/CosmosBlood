import React from 'react';
import './terminal.css';

export function TerminalTool(): React.JSX.Element {
  return (
    <div className="cosmos-tool-terminal">
      <div className="cosmos-tool-terminal-frame">
        <span className="cosmos-tool-terminal-prompt">$ _</span>
        <span>Phase 5 ready — Workspace PTY terminal</span>
        <span>Shortcut: Ctrl+J</span>
      </div>
      <p className="cosmos-aw-muted">
        Interactive PTY sessions scoped to the active workspace root will attach here in Phase 5.
      </p>
    </div>
  );
}
