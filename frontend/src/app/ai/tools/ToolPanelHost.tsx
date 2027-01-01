import React, { useState } from 'react';
import type { AgentToolId } from '../../../shared/contracts/agentTools.ts';
import { getRegisteredTool, type ToolRuntimeContext } from './ToolRegistry.ts';
import { ToolLauncher } from './ToolLauncher.tsx';
import './tools.css';

export interface ToolPanelHostProps {
  activeTool: AgentToolId | null;
  runtime: ToolRuntimeContext;
  onSelectTool: (id: AgentToolId | null) => void;
  onCollapse: () => void;
}

export function ToolPanelHost({
  activeTool,
  runtime,
  onSelectTool,
  onCollapse,
}: ToolPanelHostProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const activeEntry = activeTool ? getRegisteredTool(activeTool) : null;

  return (
    <aside
      className={`cosmos-aw-tools-rail${expanded ? ' is-expanded' : ''}`}
      aria-label="Tools alongside chat"
    >
      <header className="cosmos-aw-tools-head">
        <span className="cosmos-aw-tools-tab-active">
          {activeEntry ? activeEntry.descriptor.title : 'Tools'}
        </span>

        <div className="cosmos-aw-tools-head-ops">
          {activeEntry && (
            <button
              type="button"
              className="cosmos-aw-tools-icon-btn"
              onClick={() => onSelectTool(null)}
              title="All tools"
              aria-label="Return to tools launcher"
            >
              +
            </button>
          )}
          <button
            type="button"
            className="cosmos-aw-tools-icon-btn"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Narrow tools panel' : 'Expand tools panel'}
            aria-label={expanded ? 'Narrow tools panel' : 'Expand tools panel'}
          >
            {expanded ? '⇥' : '⇤'}
          </button>
          <button
            type="button"
            className="cosmos-aw-tools-icon-btn"
            onClick={onCollapse}
            title="Hide tools panel"
            aria-label="Hide tools panel"
          >
            ▶
          </button>
        </div>
      </header>

      <div className="cosmos-aw-tools-body">
        {activeEntry ? (
          <activeEntry.Component {...runtime} />
        ) : (
          <ToolLauncher onSelectTool={(id) => onSelectTool(id)} />
        )}
      </div>
    </aside>
  );
}
