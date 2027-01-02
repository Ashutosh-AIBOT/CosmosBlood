import React, { useEffect, useRef, useState } from 'react';
import { ptyEnd, ptyInput, ptyOutput, ptySpawn } from '../../toolClients.ts';
import './terminal.css';

export interface TerminalToolProps {
  csrfToken?: string | null;
}

const POLL_MS = 700;

export function TerminalTool({ csrfToken }: TerminalToolProps): React.JSX.Element {
  const [sid, setSid] = useState<string | null>(null);
  const [output, setOutput] = useState('');
  const [cursor, setCursor] = useState(0);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [alive, setAlive] = useState(false);
  const outputRef = useRef<HTMLPreElement | null>(null);
  const cursorRef = useRef(0);
  const currentSidRef = useRef<string | null>(null);
  const pollBusyRef = useRef(false);

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  useEffect(() => {
    currentSidRef.current = sid;
  }, [sid]);

  useEffect(() => {
    if (sid === null) return undefined;
    const timer = window.setInterval(() => {
      if (pollBusyRef.current) return;
      pollBusyRef.current = true;
      void (async () => {
        const res = await ptyOutput(sid, cursorRef.current);
        pollBusyRef.current = false;
        if (res === null) return;
        if (currentSidRef.current !== sid) return;
        if (res.chunk !== '') setOutput((prev) => prev + res.chunk);
        setCursor(res.next_cursor);
        setAlive(res.alive);
      })();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [sid]);

  useEffect(() => {
    const el = outputRef.current;
    if (el !== null) el.scrollTop = el.scrollHeight;
  }, [output]);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const res = await ptySpawn(csrfToken);
    if (res === null) {
      setNotice('Could not start a session (limit reached or browser/host unavailable).');
    } else {
      setSid(res.id);
      setOutput('');
      setCursor(0);
      cursorRef.current = 0;
      setInput('');
      setAlive(true);
    }
    setBusy(false);
  };

  const send = async () => {
    const text = input;
    if (sid === null || text === '' || busy) return;
    setBusy(true);
    const ok = await ptyInput(sid, text, csrfToken);
    if (ok) {
      setInput('');
    } else {
      setNotice('Failed to write to the session.');
    }
    setBusy(false);
  };

  const end = async () => {
    if (sid === null || busy) return;
    setBusy(true);
    await ptyEnd(sid, csrfToken);
    setSid(null);
    setOutput('');
    setCursor(0);
    cursorRef.current = 0;
    setInput('');
    setAlive(false);
    setBusy(false);
  };

  return (
    <div className="cosmos-tool-terminal">
      {sid === null ? (
        <button
          type="button"
          className="cosmos-tool-terminal-session-btn"
          onClick={() => void start()}
          disabled={busy}
          data-testid="terminal-session-start"
        >
          {busy ? 'Starting…' : 'Start session'}
        </button>
      ) : (
        <>
          <form
            className="cosmos-tool-terminal-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              type="text"
              className="cosmos-tool-terminal-session-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="command…"
              aria-label="Session command"
              disabled={!alive}
              data-testid="terminal-session-input"
            />
            <button
              type="submit"
              className="cosmos-tool-terminal-session-btn"
              disabled={input === '' || busy || !alive}
              data-testid="terminal-session-send"
            >
              {busy ? '…' : 'Send'}
            </button>
          </form>

          <pre className="cosmos-tool-terminal-session-log" ref={outputRef} data-testid="terminal-output">
            {output}
          </pre>

          {!alive && (
            <p className="cosmos-tool-terminal-session-ended" data-testid="terminal-session-ended">
              session ended
            </p>
          )}

          <button
            type="button"
            className="cosmos-tool-terminal-session-btn"
            onClick={() => void end()}
            disabled={busy}
            data-testid="terminal-session-end"
          >
            End session
          </button>
        </>
      )}

      {notice && <p className="cosmos-aw-muted" role="alert">{notice}</p>}

      <div className="cosmos-tool-terminal-note">
        <strong>Line-based session console</strong>
        <p className="cosmos-aw-muted">
          Line-based session (non-TTY): no prompt/line-editing; output streams via cursor drain.
          Interactive PTY (real TTY) awaits the session-broker design — ticket 128. Shortcut:{' '}
          <span className="cosmos-aw-mono">Ctrl+J</span>
        </p>
      </div>
    </div>
  );
}