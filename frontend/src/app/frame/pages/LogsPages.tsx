import React from 'react';

interface LogsPagesProps {
  item: string;
  level: string;
}

const LOGS_DATA: Record<string, { title: string; entries: { time: string; level: string; message: string }[] }> = {
  'card-logs': {
    title: 'Card Logs',
    entries: [
      { time: '10:42:01', level: 'info', message: 'Card scope initialized' },
      { time: '10:42:03', level: 'info', message: 'Agent session started' },
      { time: '10:42:07', level: 'warn', message: 'MCP approval pending: dangerous_write' },
    ],
  },
  'today-analysis': {
    title: 'Today Analysis',
    entries: [
      { time: '09:00:00', level: 'info', message: 'Session started' },
      { time: '10:15:22', level: 'info', message: '3 agent turns completed' },
      { time: '10:30:00', level: 'info', message: '0 errors recorded' },
    ],
  },
  history: {
    title: 'History',
    entries: [
      { time: 'Jan 01', level: 'info', message: 'Scope switched to L8 Earthly Being Identity' },
      { time: 'Jan 01', level: 'info', message: 'Card created: Primary card' },
      { time: 'Jan 01', level: 'info', message: 'Agent thread created' },
    ],
  },
};

export function LogsPages({ item, level }: LogsPagesProps): React.JSX.Element {
  const data = LOGS_DATA[item];
  if (!data) {
    return (
      <section className="cosmos-logs-page">
        <div className="cosmos-page-header">
          <h2 className="cosmos-page-title">Logs</h2>
          <span className="cosmos-page-badge">{level}</span>
        </div>
        <p className="cosmos-page-empty">Log view not found.</p>
      </section>
    );
  }

  return (
    <section className="cosmos-logs-page">
      <div className="cosmos-page-header">
        <h2 className="cosmos-page-title">{data.title}</h2>
        <span className="cosmos-page-badge">{level}</span>
      </div>
      <div className="cosmos-logs-list">
        {data.entries.map((e) => (
          <div key={`${e.time}-${e.message}`} className="cosmos-log-entry">
            <span className="cosmos-log-time">{e.time}</span>
            <span className={`cosmos-log-level is-${e.level}`}>{e.level}</span>
            <span className="cosmos-log-message">{e.message}</span>
          </div>
        ))}
        {data.entries.length === 0 && <p className="cosmos-page-empty">No log entries recorded.</p>}
      </div>
    </section>
  );
}
