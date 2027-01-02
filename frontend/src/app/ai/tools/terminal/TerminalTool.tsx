import React from 'react';
import './terminal.css';

export function TerminalTool(): React.JSX.Element {
  return (
    <div className="cosmos-tool-terminal">
      <strong>Workspace terminal — backend not mounted</strong>
      <p className="cosmos-aw-muted">
        An interactive PTY needs a server-side PTY session with streamed IO, which is scheduled as
        a P3 ticket. No shell is attached here on purpose — a fake prompt would be worse than an
        honest empty pane.
      </p>
      <p className="cosmos-aw-muted">
        Until then, workspace file operations live in the Files tool and git inspection in the
        Review tool. Shortcut: <span className="cosmos-aw-mono">Ctrl+J</span>
      </p>
    </div>
  );
}