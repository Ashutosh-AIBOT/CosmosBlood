import React from 'react';

export function ProfileHeroCard(): React.JSX.Element {
  return (
    <article className="cosmos-profile-hero" aria-label="Profile hero">
      <div className="cosmos-profile-avatar-large">A</div>
      <div className="cosmos-profile-hero-content">
        <h1>Ashutosh</h1>
        <p className="cosmos-profile-headline">Protect my family and all my loved ones.</p>
        <span className="cosmos-profile-badge">L8 · User (Earthly Identity)</span>
        <button type="button" className="cosmos-profile-btn">Edit Profile</button>
      </div>
      <div className="cosmos-profile-stats">
        <div className="cosmos-profile-stat">
          <span className="cosmos-profile-stat-value">3</span>
          <span className="cosmos-profile-stat-label">Owned Companies</span>
        </div>
        <div className="cosmos-profile-stat">
          <span className="cosmos-profile-stat-value">12</span>
          <span className="cosmos-profile-stat-label">Connections</span>
        </div>
        <div className="cosmos-profile-stat">
          <span className="cosmos-profile-stat-value">24</span>
          <span className="cosmos-profile-stat-label">Joined (mo)</span>
        </div>
      </div>
      <p className="cosmos-profile-life-goal">
        Life goal: Protect my family and all my loved ones from everything, even from death, until my own death.
      </p>
    </article>
  );
}