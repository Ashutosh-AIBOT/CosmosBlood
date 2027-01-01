import React from 'react';
import './followups.css';

export function FollowupsTool(): React.JSX.Element {
  return (
    <div className="cosmos-tool-followups">
      <strong>Phase 3 ready — Follow-ups</strong>
      <p className="cosmos-aw-muted">
        Queue next prompts, verification checklists, and scheduled review items tied to the current thread.
      </p>
    </div>
  );
}
