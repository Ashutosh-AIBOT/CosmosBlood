import React from 'react';
import './sidechat.css';

export function SideChatTool(): React.JSX.Element {
  return (
    <div className="cosmos-tool-sidechat">
      <strong>Phase 4 ready — Side chat</strong>
      <p className="cosmos-aw-muted">
        Ask quick off-topic or follow-up questions in an isolated thread without polluting the main conversation.
      </p>
      <p className="cosmos-aw-muted">
        Shortcut: <span className="cosmos-aw-mono">Ctrl+Shift+J</span>
      </p>
    </div>
  );
}
