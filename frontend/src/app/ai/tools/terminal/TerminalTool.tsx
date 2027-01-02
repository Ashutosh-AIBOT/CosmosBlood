import React, { useState } from 'react';
import { workspaceExec, type WorkspaceExecResult } from '../../toolClients.ts';
import './terminal.css';

export interface TerminalToolProps {
  csrfToken?: string | null;
}

export function TerminalTool({ csrfToken }: TerminalToolProps): React.JSX.Element {
  const [command, setCommand] = useState('');
  const [argsText, setArgsText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<WorkspaceExecResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd || busy) return;
    const args = argsText.trim().length > 0 ? argsText.trim().split(/\s+/) : [];
    setBusy(true);
    setNotice(null);
    const res = await workspaceExec(cmd, args, csrfToken);
    if (res === null) {
      setNotice('Command failed (validation, missing program, or server error).');
    } else {
      setResult(res);
    }
    setBusy(false);
  };

  return (
    <div className="cosmos-tool-terminal">
      <form className="cosmos-tool-terminal-form" onSubmit={(e) => void run(e)}>
        <input
          type="text"
          className="cosmos-tool-terminal-command"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="command (e.g. git)"
          aria-label="Command"
          data-testid="terminal-command"
        />
        <input
          type="text"
          className="cosmos-tool-terminal-args"
          value={argsText}
          onChange={(e) => setArgsText(e.target.value)}
          placeholder="args, space-separated"
          aria-label="Command arguments"
          data-testid="terminal-args"
        />
        <button
          type="submit"
          className="cosmos-tool-terminal-run"
          disabled={!command.trim() || busy}
          data-testid="terminal-run"
        >
          {busy ? '…' : 'Run'}
        </button>
      </form>

      {result !== null && (
        <div className="cosmos-tool-terminal-output" data-testid="terminal-output">
          <div className="cosmos-tool-terminal-meta">
            <span className={`cosmos-aw-pill-inline${result.exit_code === 0 ? ' is-ok' : ' is-bad'}`}>
              exit {result.exit_code}
              {result.timed_out ? ' (timeout)' : ''}
            </span>
            <span className="cosmos-aw-muted">
              {result.duration_ms} ms{result.truncated ? ' · output truncated' : ''}
            </span>
          </div>
          {result.stdout.length > 0 && (
            <pre className="cosmos-tool-terminal-pre" data-testid="terminal-stdout">{result.stdout}</pre>
          )}
          {result.stderr.length > 0 && (
            <pre className="cosmos-tool-terminal-pre is-stderr">{result.stderr}</pre>
          )}
        </div>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-terminal-note">
        <strong>One-shot workspace console</strong>
        <p className="cosmos-aw-muted">
          Single command, argv-direct (no shell, no pipes), workspace cwd, scrubbed env, 10 s
          timeout, 64 KiB output cap, every run audited. Interactive PTY awaits the openpty shim —
          ticket 128. Shortcut: <span className="cosmos-aw-mono">Ctrl+J</span>
        </p>
      </div>
    </div>
  );
}