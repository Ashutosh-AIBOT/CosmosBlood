import React from 'react';

export function ProfileAlertsPanel(): React.JSX.Element {
  return (
    <section className="cosmos-profile-alerts" aria-label="Alerts">
      <h2>Alerts</h2>
      <article className="cosmos-profile-alert">
        <strong>Invite from Acme Corp</strong>
        <p className="cosmos-profile-muted">You have been invited to join Acme Corp (L9).</p>
        <div className="cosmos-profile-alert-actions">
          <button type="button" className="cosmos-profile-btn-small">Accept</button>
          <button type="button" className="cosmos-profile-btn-small">Decline</button>
        </div>
      </article>
      <p className="cosmos-profile-muted">No pending connections.</p>
    </section>
  );
}