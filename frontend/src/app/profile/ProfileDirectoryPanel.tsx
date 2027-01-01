import React from 'react';

export function ProfileDirectoryPanel(): React.JSX.Element {
  return (
    <section className="cosmos-profile-directory" aria-label="Directory">
      <h2>People &amp; Companies</h2>
      <div className="cosmos-profile-grid">
        <article className="cosmos-profile-dir-card">
          <h3>Alice Chen</h3>
          <p className="cosmos-profile-muted">L8 · User (Earthly Identity)</p>
        </article>
        <article className="cosmos-profile-dir-card">
          <h3>Acme Corp</h3>
          <p className="cosmos-profile-muted">L9 · Company / Workspace</p>
        </article>
        <article className="cosmos-profile-dir-card">
          <h3>Bob Rivera</h3>
          <p className="cosmos-profile-muted">L8 · User (Earthly Identity)</p>
        </article>
      </div>
      <p className="cosmos-profile-empty">No more results.</p>
    </section>
  );
}