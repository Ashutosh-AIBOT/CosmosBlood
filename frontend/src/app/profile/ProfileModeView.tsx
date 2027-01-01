import React from 'react';

export function ProfileModeView(): JSX.Element {
  return (
    <section className="cosmos-card cosmos-stack" aria-label="Profile Mode">
      <h1>Profile</h1>
      <p className="cosmos-muted">
        Personal identity, companies, feed, and messaging &mdash; linked through Settings &gt; Profile.
      </p>
      <div className="cosmos-row">
        <button type="button" className="cosmos-btn-secondary">Edit Profile</button>
        <button type="button" className="cosmos-btn-secondary">My Companies</button>
        <button type="button" className="cosmos-btn-secondary">Messages</button>
      </div>
    </section>
  );
}