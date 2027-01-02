import React from 'react';
import { AGENT_TOOLS, type AgentToolId } from '../../../shared/contracts/agentTools.ts';

export interface ToolLauncherProps {
  onSelectTool: (id: AgentToolId) => void;
}

function ToolIcon({ id }: { id: AgentToolId }): React.JSX.Element {
  switch (id) {
    case 'browser':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" />
        </svg>
      );
    case 'files':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      );
    case 'review':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="6" cy="6" r="2.5" />
          <circle cx="6" cy="18" r="2.5" />
          <circle cx="18" cy="6" r="2.5" />
          <path d="M6 8.5v7" />
          <path d="M18 8.5c0 4-6 3-12 7" />
        </svg>
      );
    case 'followups':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'terminal':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 17l6-6-6-6" />
          <path d="M12 19h8" />
        </svg>
      );
    case 'context':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 17h4" />
        </svg>
      );
    case 'sidechat':
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
  }
}

export function ToolLauncher({ onSelectTool }: ToolLauncherProps): React.JSX.Element {
  return (
    <div className="cosmos-tool-launcher">
      <h2 className="cosmos-tool-launcher-title">Your tools, alongside chat</h2>
      <p className="cosmos-tool-launcher-sub">Open a tool pane without leaving this conversation.</p>

      <div className="cosmos-tool-launcher-grid">
        {AGENT_TOOLS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className="cosmos-tool-card"
            data-testid={`tool-open-${tool.id}`}
            onClick={() => onSelectTool(tool.id)}
          >
            <span className="cosmos-tool-card-left">
              <span className="cosmos-tool-card-icon">
                <ToolIcon id={tool.id} />
              </span>
              <span className="cosmos-tool-card-text">
                <span className="cosmos-tool-card-name">{tool.title}</span>
                <span className="cosmos-tool-card-desc">{tool.subtitle}</span>
              </span>
            </span>
            {tool.shortcut && <kbd className="cosmos-tool-kbd">{tool.shortcut}</kbd>}
          </button>
        ))}
      </div>
    </div>
  );
}
