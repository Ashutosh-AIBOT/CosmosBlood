import React from 'react';

export function ProfilePersonalSidebar(): React.JSX.Element {
  return (
    <aside className="cosmos-profile-personal-sidebar" aria-label="Personal sidebar">
      <div className="cosmos-profile-avatar">A</div>
      <div className="cosmos-profile-name">Ashutosh</div>
      <div className="cosmos-profile-handle">@ashutosh</div>
      <nav className="cosmos-profile-links">
        <button type="button" className="cosmos-profile-link">My Profile</button>
        <button type="button" className="cosmos-profile-link">My Companies</button>
        <button type="button" className="cosmos-profile-link">Messages</button>
      </nav>
      <button type="button" className="cosmos-profile-btn">Edit Profile &rarr;</button>
    </aside>
  );
}