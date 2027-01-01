import React, { useEffect, useRef } from 'react';
import type { AgentCliEntry } from '../CosmosAgentPanel.tsx';
import './composer.css';

export type ComposerMode = 'build' | 'ask' | 'edit';

export interface AgentComposerProps {
  draft: string;
  busy: boolean;
  selectedCli: string;
  effort: 'low' | 'medium' | 'high';
  routingMode: 'Auto' | 'Pinned';
  composerMode: ComposerMode;
  workspaceLabel: string;
  contextPercent: number;
  clis: AgentCliEntry[];
  floating?: boolean;
  onDraftChange: (val: string) => void;
  onSelectCli: (id: string) => void;
  onEffortChange: (effort: 'low' | 'medium' | 'high') => void;
  onComposerModeChange: (mode: ComposerMode) => void;
  onSend: () => void;
  onStop: () => void;
  onAttachClick?: () => void;
  onVoiceClick?: () => void;
}

export function AgentComposer({
  draft,
  busy,
  selectedCli,
  effort,
  routingMode,
  composerMode,
  workspaceLabel,
  contextPercent,
  clis,
  floating = false,
  onDraftChange,
  onSelectCli,
  onEffortChange,
  onComposerModeChange,
  onSend,
  onStop,
  onAttachClick,
  onVoiceClick,
}: AgentComposerProps): React.JSX.Element {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const clampedPct = Math.max(0, Math.min(100, Math.round(contextPercent)));
  const ringRadius = 6;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - clampedPct / 100);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [draft]);

  return (
    <div className={`cosmos-aw-composer-wrap${floating ? ' is-floating' : ''}`}>
      <div className="cosmos-aw-composer-card">
        <textarea
          ref={textareaRef}
          className="cosmos-aw-textarea"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          placeholder="Do anything, or @ to add files and agents"
          rows={1}
          aria-label="Message Cosmos Agent"
        />

        <div className="cosmos-aw-toolbar">
          <div className="cosmos-aw-toolbar-group">
            <button
              type="button"
              className="cosmos-aw-chip-btn is-icon"
              onClick={onAttachClick}
              title="Add files or context"
              aria-label="Add files or context"
            >
              +
            </button>

            <span className="cosmos-aw-dir-chip" title={`Workspace: ${workspaceLabel}`}>
              {workspaceLabel}
            </span>

            <span className="cosmos-aw-auto-pill" title={`Routing mode: ${routingMode}`}>
              {routingMode}
            </span>

            <select
              className="cosmos-aw-select"
              value={composerMode}
              onChange={(e) => onComposerModeChange(e.target.value as ComposerMode)}
              aria-label="Composer mode"
            >
              <option value="build">build</option>
              <option value="ask">ask</option>
              <option value="edit">edit</option>
            </select>

            <select
              className="cosmos-aw-select"
              value={selectedCli}
              onChange={(e) => onSelectCli(e.target.value)}
              aria-label="Model CLI"
            >
              <option value="auto">Auto</option>
              {clis.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}{c.installed ? '' : ' (missing)'}
                </option>
              ))}
            </select>

            <select
              className="cosmos-aw-select"
              value={effort}
              onChange={(e) => onEffortChange(e.target.value as 'low' | 'medium' | 'high')}
              aria-label="Effort"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="cosmos-aw-toolbar-group">
            <span
              className="cosmos-aw-ring-wrap"
              title={`Context usage: ${clampedPct}%`}
              aria-label={`Context usage ${clampedPct}%`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <circle
                  cx="8"
                  cy="8"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="2"
                />
                <circle
                  cx="8"
                  cy="8"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="2"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 8 8)"
                />
              </svg>
            </span>

            <button
              type="button"
              className="cosmos-aw-chip-btn is-icon"
              onClick={onVoiceClick}
              title="Voice input"
              aria-label="Voice input"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="12" rx="3" />
                <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                <path d="M12 19v2" />
              </svg>
            </button>

            {busy ? (
              <button
                type="button"
                className="cosmos-aw-send is-stop"
                onClick={onStop}
                title="Stop generating"
                aria-label="Stop generating"
              >
                ■
              </button>
            ) : (
              <button
                type="button"
                className="cosmos-aw-send"
                disabled={!draft.trim()}
                onClick={onSend}
                title="Send message"
                aria-label="Send message"
              >
                ↑
              </button>
            )}
          </div>
        </div>
      </div>

      {!floating && (
        <div className="cosmos-aw-composer-hint">
          <span>Enter to send · Shift+Enter newline</span>
        </div>
      )}
    </div>
  );
}
